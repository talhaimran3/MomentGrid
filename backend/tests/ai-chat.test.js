import test from 'node:test';
import assert from 'node:assert/strict';
import { executeAssistantTool, hasExplicitRetryIntent, runAssistantTurn } from '../src/services/ai-chat.js';

const owner = 'owner@example.com';
const other = 'other@example.com';
const now = new Date('2026-12-30T10:00:00.000Z');

function fixture() {
  const projects = [
    { id: 'project-owned', owner, document: {
      name: 'Ranking moments', mode: 'Ranking Videos',
      design: { ratio: '9:16', title: 'Top moments' },
      clips: [{ id: 'clip-1', rank: 1, label: 'First clip', start: 0, end: 8 }],
      assets: [{ id: 'asset-1', name: 'source.mp4', kind: 'video', duration: 8 }]
    }, updatedAt: now },
    { id: 'project-private', owner: other, document: { name: 'Private project', clips: [], assets: [] }, updatedAt: now }
  ];
  const jobs = [{
    id: 'job-1', projectId: 'project-owned', kind: 'render', state: 'failed', progress: 35,
    result: { diagnostic: { stage: 'Render', code: 'FFPROBE_MISSING', detail: 'ffprobe could not be found' } }, createdAt: now
  }];
  const messages = [];
  const usageEvents = [];
  const thread = { id: 'thread-1', owner, title: 'New conversation', provider: 'gemini', model: 'gemini-3.1-flash-lite' };
  const db = {
    studioProject: {
      async findMany({ where }) { return projects.filter(project => project.owner === where.owner); },
      async findFirst({ where }) { return projects.find(project => project.id === where.id && project.owner === where.owner) || null; }
    },
    studioJob: {
      async findMany({ where }) {
        const ids = where.projectId?.in || [where.projectId];
        return jobs.filter(job => ids.includes(job.projectId));
      }
    },
    aiRoutingPolicy: { async findUnique() { return null; } },
    aiUsageEvent: {
      async create({ data }) { const row = { ...data, id: String(usageEvents.length), createdAt: now }; usageEvents.push(row); return row; },
      async update({ where, data }) { Object.assign(usageEvents.find(row => row.id === where.id), data); }
    },
    aiChatMessage: {
      async create({ data }) { const row = { ...data, id: 'message-' + messages.length, createdAt: new Date(now.getTime() + messages.length) }; messages.push(row); return row; },
      async findMany() { return [...messages].sort((a, b) => b.createdAt - a.createdAt); }
    },
    aiChatThread: {
      async update({ data }) { Object.assign(thread, data); return { ...thread }; }
    }
  };
  return { db, messages, usageEvents, thread };
}

test('read-only project tools return only projects owned by the signed-in user', async () => {
  const { db } = fixture();
  const result = await executeAssistantTool('list_projects', {}, { owner, db });
  assert.equal(result.count, 1);
  assert.equal(result.projects[0].id, 'project-owned');
  assert.equal(result.projects[0].name, 'Ranking moments');
  assert.ok(!JSON.stringify(result).includes('project-private'));
});

test('project detail and recent-job tools are scoped to the signed-in user', async () => {
  const { db } = fixture();
  const detail = await executeAssistantTool('get_project_details', { projectId: 'project-owned' }, { owner, db });
  assert.equal(detail.rankedClips[0].label, 'First clip');
  assert.equal(detail.recentJobs[0].diagnostic.code, 'FFPROBE_MISSING');
  const hidden = await executeAssistantTool('get_project_details', { projectId: 'project-private' }, { owner, db });
  assert.deepEqual(hidden, { error: 'Project not found in this account.' });
  const recent = await executeAssistantTool('get_recent_jobs', {}, { owner, db });
  assert.equal(recent.jobs.length, 1);
  assert.equal(recent.jobs[0].project, 'Ranking moments');
});

test('assistant can call one read-only project tool and then return a stored final response', async () => {
  const { db, messages, usageEvents, thread } = fixture();
  const prompts = [];
  let attempt = 0;
  const ai = {
    async generateTextDetailed(provider, model, prompt) {
      prompts.push(prompt);
      attempt++;
      return {
        output: attempt === 1
          ? JSON.stringify({ type: 'tool_call', name: 'list_projects', arguments: {} })
          : JSON.stringify({ type: 'final', message: 'You have one project called Ranking moments.' }),
        usage: { inputTokens: 30, outputTokens: 15, totalTokens: 45 }
      };
    }
  };
  const result = await runAssistantTurn({
    thread: { ...thread },
    owner,
    message: 'Show my projects',
    db,
    ai
  });
  assert.equal(attempt, 2);
  assert.equal(result.message.content, 'You have one project called Ranking moments.');
  assert.deepEqual(result.message.tools, ['list_projects']);
  assert.equal(messages.length, 2);
  assert.equal(messages[0].role, 'user');
  assert.equal(messages[1].role, 'assistant');
  assert.equal(usageEvents.length, 2);
  assert.ok(prompts[1].includes('Ranking moments'));
  assert.equal(result.thread.title, 'Show my projects');
});

test('assistant retry tool only prepares a confirmation record and never queues the job', async () => {
  const { db } = fixture();
  const project = await db.studioProject.findFirst({ where: { id: 'project-owned', owner } });
  const failedJob = {
    id: 'job-1', projectId: 'project-owned', kind: 'render', state: 'failed',
    result: { diagnostic: { code: 'FFPROBE_MISSING' } }
  };
  db.studioJob.findFirst = async ({ where }) =>
    where.id === failedJob.id && where.projectId === project.id ? failedJob : null;
  let savedApproval;
  db.aiActionApproval = {
    create: async ({ data }) => { savedApproval = data; return data; }
  };
  let queueAdds = 0;
  const queue = {
    getJob: async () => ({
      name: 'studio-render',
      data: { id: failedJob.id, projectId: project.id, doc: project.document },
      getState: async () => 'failed'
    }),
    add: async () => { queueAdds++; }
  };

  const result = await executeAssistantTool('propose_retry_job', {
    projectId: project.id, jobId: failedJob.id
  }, { owner, db, queue, threadId: 'thread-1' });

  assert.equal(result.action.status, 'pending');
  assert.equal(result.action.kind, 'retry-studio-job');
  assert.equal(savedApproval.owner, owner);
  assert.equal(savedApproval.threadId, 'thread-1');
  assert.equal(savedApproval.expiresAt.getTime() > Date.now(), true);
  assert.equal(queueAdds, 0, 'preparing approval must not submit a BullMQ job');
});

test('retry approvals require a direct request rather than a question or refusal', () => {
  assert.equal(hasExplicitRetryIntent('Please retry the failed job.'), true);
  assert.equal(hasExplicitRetryIntent('Can you rerun this job?'), true);
  assert.equal(hasExplicitRetryIntent('I want you to retry job 123.'), true);
  assert.equal(hasExplicitRetryIntent('How do I retry a failed job?'), false);
  assert.equal(hasExplicitRetryIntent('Should I retry the job?'), false);
  assert.equal(hasExplicitRetryIntent('Do not retry that job.'), false);
});

test('source tools honor repository and context permissions',async()=>{
  const db={knowledgeSettings:{findUnique:async()=>({enabled:true,shareContext:false,repository:true})}};
  const denied=await executeAssistantTool('read_source_file',{path:'backend/src/services/studio-worker.js'},{owner,db});
  assert.match(denied.error,/sharing is disabled/);
  db.knowledgeSettings.findUnique=async()=>({enabled:true,shareContext:true,repository:false});
  const rejected=await executeAssistantTool('trace_source_dependencies',{path:'backend/src/services/studio-worker.js'},{owner,db});
  assert.match(rejected.error,/Repository source sharing is disabled/);
});

test('error-to-code lookup uses owner-scoped diagnostics and redacted source search',async()=>{
  const db={knowledgeSettings:{findUnique:async()=>({enabled:true,shareContext:true,repository:true,activity:true,embeddingProvider:'keyword'})},
    studioJob:{findFirst:async({where})=>{
      assert.equal(where.project.owner,owner);assert.equal(where.state,'failed');assert.equal(where.id,'job-1');
      return {id:'job-1',kind:'render',state:'failed',createdAt:now,result:{diagnostic:{stage:'Render',code:'FFPROBE_MISSING',detail:'ffprobe failed. password=hidden'}}};
    }},
    $queryRaw:async(strings,...params)=>{
      assert.ok(params.includes(owner));
      assert.ok(params.every(value=>typeof value!=='string'||!value.includes('hidden')));
      return [{id:'chunk',kind:'repository',title:'backend/src/integrations/media/ffmpeg.js',sourceRef:'ffmpeg.js @ abc',part:1,lineStart:1,lineEnd:20,text:'runFFmpegDiagnostic',indexedAt:now}];
    }};
  const result=await executeAssistantTool('diagnose_workspace_error',{jobId:'job-1'},{owner,db});
  assert.equal(result.job.id,'job-1');assert.ok(!JSON.stringify(result).includes('hidden'));
  assert.equal(result.sources[0].title,'backend/src/integrations/media/ffmpeg.js');
  db.knowledgeSettings.findUnique=async()=>({enabled:true,shareContext:true,repository:true,activity:false});
  assert.match((await executeAssistantTool('diagnose_workspace_error',{jobId:'job-1'},{owner,db})).error,/Activity|activity/);
});
