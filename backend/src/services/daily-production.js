import { randomUUID } from 'node:crypto';
import prisma from '../config/prisma.js';
import { getMediaQueue } from '../queues/media.queue.js';
import { reserveWorkspaceStorage, jobStorageAllowance } from './studio-storage.js';
import { prepareRun, busyStates, taskName } from './automation.js';
import { searchVideos } from './research.js';
import { saveDiscoverySnapshots } from './discovery.js';

const dayMs = 86400000;

export async function tickDailyProduction(db = prisma, queue = getMediaQueue, now = Date.now()) {
  const schedules = await db.studioJob.findMany({where:{kind:'daily-production',state:'enabled'},take:10});
  for (const schedule of schedules) {
    const saved = schedule.result;
    if (!saved || now < saved.nextAt) continue;
    try {
      const claimed = await db.$transaction(async tx => {
        const current = await tx.studioJob.findUnique({where:{id:schedule.id}});
        if (!current || current.state !== 'enabled' || current.result.nextAt > now) return null;
        const plan = current.result;
        const window = Math.floor((now-plan.anchor)/dayMs);
        const count = plan.window === window ? plan.createdToday : 0;
        if (count >= plan.target) {
          await tx.studioJob.update({where:{id:current.id},data:{result:{...plan,nextAt:plan.anchor+(window+1)*dayMs}}});
          return null;
        }
        if (await tx.studioJob.count({where:{projectId:current.projectId,state:{in:busyStates}}})) return null;
        // Existing per-project resource cap stays in force, including recurring work.
        const total = await tx.studioJob.count({where:{projectId:current.projectId,kind:{notIn:['workflow-template','daily-production','project-version','design-preset']}}});
        if (total >= 20) {
          await tx.studioJob.update({where:{id:current.id},data:{state:'paused',result:{...plan,message:'Project processing allowance reached.'}}});
          return null;
        }
        const project = await tx.studioProject.findUnique({where:{id:current.projectId},include:{assets:true}});
        const result = prepareRun(project,{...plan.config,rightsConfirmed:true});
        result.dailyScheduleId = current.id;
        await reserveWorkspaceStorage(tx, jobStorageAllowance('workflow'));
        const row = await tx.studioJob.create({data:{id:randomUUID(),projectId:project.id,kind:'workflow',state:'waiting',result}});
        await tx.studioJob.update({where:{id:current.id},data:{result:{...plan,window,createdToday:count+1,nextAt:now+60000,message:''}}});
        return {row,owner:project.owner,discover:count === 0 ? plan.discoverQuery : ''};
      },{isolationLevel:'Serializable'});
      if (!claimed) continue;
      const {row,owner,discover} = claimed;
      try {
        await queue().add(taskName,{id:row.id,ticket:row.result.ticket},{jobId:row.result.ticket,attempts:3,backoff:{type:'exponential',delay:5000}});
      } catch {
        await db.studioJob.updateMany({where:{id:row.id,state:'waiting'},data:{state:'failed'}});
      }
      if (discover) {
        try {
          const result = await searchVideos({query:discover,days:7,order:'relevance'},db);
          await saveDiscoverySnapshots(db, owner, result.videos || []);
          // No external media is downloaded or approved by a metadata search.
          const latest = await db.studioJob.findUnique({where:{id:schedule.id}});
          if (latest) await db.studioJob.updateMany({where:{id:schedule.id,result:{equals:latest.result}},
            data:{result:{...latest.result,discovery:result.videos,discoveredAt:result.checkedAt}}});
        } catch { /* A quota or discovery failure never authorizes a source. */ }
      }
    } catch (error) {
      if (error.code === 'P2034') continue;
      const latest = await db.studioJob.findUnique({where:{id:schedule.id}});
      if (latest?.state === 'enabled') await db.studioJob.updateMany({where:{id:schedule.id,result:{equals:latest.result}},
        data:{state:'paused',result:{...latest.result,message:error.status ? error.message : 'Production paused. Check storage, queue and approved project sources.'}}});
    }
  }
}
