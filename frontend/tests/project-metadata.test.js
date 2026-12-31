import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanProjectDetails, projectFolders, projectsInFolder } from '../src/features/projects/project-details.js';
import { projectDetails, validateDocument, updateProjectDetails } from '../../backend/src/services/studio-document.js';
import { updateProjectMetadata } from '../src/api/studio.js';

function document() {
  return {name:'Original',mode:'Ranking Videos',script:'',assets:[],clips:[],tracks:[],
    design:{ratio:'9:16',fit:'contain',background:'#000000',textColor:'#ffffff',title:'',caption:'',
      watermark:'',fontSize:48,volume:100,muted:false}};
}

test('cloud folder labels are sorted and projects can be filtered including legacy unfiled projects', () => {
  const projects = [{id:'1',name:'One',folder:'Sports'},{id:'2',name:'Two'},
    {id:'3',name:'Three',folder:'Comedy'},{id:'4',name:'Four',folder:'Sports'}];
  assert.deepEqual(projectFolders(projects),['Comedy','Sports']);
  assert.deepEqual(projectsInFolder(projects,'folder:Sports').map(p=>p.id),['1','4']);
  assert.deepEqual(projectsInFolder(projects,'folder:').map(p=>p.id),['2']);
  assert.equal(projectsInFolder(projects,'all').length,4);
});

test('project names and folder labels validate on both frontend and backend', () => {
  for (const validate of [cleanProjectDetails,projectDetails]) {
    assert.deepEqual(validate('  Top 5  ',' Sports '),{name:'Top 5',folder:'Sports'});
    assert.deepEqual(validate('Top 5'),{name:'Top 5',folder:''});
    for (const [name,folder] of [[' ','Sports'],['a'.repeat(81),'Sports'],['Test','a'.repeat(61)],['Test','a/b'],['Test','a\\b']]) {
      assert.throws(()=>validate(name,folder));
    }
  }
  assert.equal(validateDocument(document()),0);
  assert.equal(validateDocument({...document(),folder:'Sports'}),0);
  assert.throws(()=>validateDocument({...document(),folder:'../private'}));
});

test('rename and move update only metadata while retaining the full project document and owner', async () => {
  const original = {...document(),folder:'Old',tracks:[{id:'existing-track'}]};
  const item={id:'project-id',owner:'owner@example.com',updatedAt:new Date(),document:original};
  let captured;
  const db={studioProject:{updateMany:async args=>{captured=args;return {count:1};}}};
  const result=await updateProjectDetails(db,item,' New name ',' New folder ');
  assert.deepEqual(result,{name:'New name',folder:'New folder'});
  assert.deepEqual(captured.where,{id:item.id,owner:item.owner,updatedAt:item.updatedAt});
  assert.deepEqual(captured.data.document,{...original,...result});
  assert.equal(original.name,'Original');
});

test('concurrent project edits are rejected rather than overwritten during rename', async () => {
  const item={id:'project-id',owner:'owner@example.com',updatedAt:new Date(),document:document()};
  const db={studioProject:{updateMany:async()=>({count:0})}};
  await assert.rejects(updateProjectDetails(db,item,'New','Sports'),{status:409});
});

test('metadata API uses session-bound CSRF and sends no media or timeline data', async () => {
  const previous = globalThis.fetch;
  const calls=[];
  globalThis.fetch = async (url,options) => {
    calls.push({url,options});
    return {ok:true,json:async()=>calls.length===1?{csrfToken:'session-test',projects:[]}:{name:'New',folder:'Sports'}};
  };
  try {
    assert.deepEqual(await updateProjectMetadata('project-id',{name:'New',folder:'Sports'}),{name:'New',folder:'Sports'});
    assert.equal(calls[1].url,'/api/studio/project-id/metadata');
    assert.equal(calls[1].options.method,'POST');
    assert.equal(calls[1].options.headers['X-MomentGrid-Studio'],'session-test');
    assert.deepEqual(JSON.parse(calls[1].options.body),{name:'New',folder:'Sports'});
  } finally {globalThis.fetch=previous;}
});
