import { useState, useEffect, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { usePipelineStore, DEFAULT_STAGES } from '../stores/pipelineStore';
import { useAppStore } from '../stores/appStore';
import { initCollections, getPipelines, createPipeline, deletePipeline, getCandidates, createCandidate, updateCandidate, deleteCandidate } from '../services/database';
import { sendCandidateAlert, sendPipelineSummary, sendDailyDigest } from '../services/slack';
import { createCandidateMicrosite } from '../services/microsites';
import Modal from '../components/common/Modal';

const STAGE_COLORS = {
  Sourced: 'border-gray-300 bg-gray-50 dark:border-gray-600 dark:bg-gray-800/50',
  Contacted: 'border-blue-300 bg-blue-50 dark:border-blue-700 dark:bg-blue-900/20',
  Screening: 'border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/20',
  Interview: 'border-purple-300 bg-purple-50 dark:border-purple-700 dark:bg-purple-900/20',
  Offer: 'border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900/20',
  Hired: 'border-primary-300 bg-primary-50 dark:border-primary-700 dark:bg-primary-900/20',
};
const NOTIFY_STAGES = ['Interview', 'Offer', 'Hired'];

export default function Pipeline() {
  const store = usePipelineStore();
  const showToast = useAppStore(s => s.showToast);
  const user = useAppStore(s => s.user);
  const [showNewPipeline, setShowNewPipeline] = useState(false);
  const [showAddCandidate, setShowAddCandidate] = useState(false);
  const [showSlackSettings, setShowSlackSettings] = useState(false);
  const [newPipeline, setNewPipeline] = useState({ name: '', role: '', slackChannel: '' });
  const [newCandidate, setNewCandidate] = useState({ name: '', email: '', linkedin: '', notes: '' });
  const [slackTarget, setSlackTarget] = useState('');

  useEffect(() => {
    (async () => {
      initCollections();
      const [pipes, cands] = await Promise.all([getPipelines(), getCandidates()]);
      store.setPipelines(pipes);
      store.setCandidates(cands);
      if (pipes.length > 0 && !store.activePipelineId) store.setActivePipeline(pipes[0].id);
    })();
  }, []);

  const handleCreatePipeline = async () => {
    if (!newPipeline.name) return;
    try {
      const doc = await createPipeline({ name: newPipeline.name, role: newPipeline.role, stages: DEFAULT_STAGES, status: 'active', slackChannel: newPipeline.slackChannel, createdBy: user?.name || 'anonymous' });
      if (doc) { store.addPipeline(doc); store.setActivePipeline(doc.id); }
      setNewPipeline({ name: '', role: '', slackChannel: '' });
      setShowNewPipeline(false);
      showToast('Pipeline created!');
    } catch (e) { showToast(e.message, 'error'); }
  };

  const handleDeletePipeline = async (id) => {
    if (!confirm('Delete this pipeline and all its candidates?')) return;
    await deletePipeline(id);
    store.removePipeline(id);
    showToast('Pipeline deleted');
  };

  const handleAddCandidate = async () => {
    if (!newCandidate.name || !store.activePipelineId) return;
    try {
      const doc = await createCandidate({ ...newCandidate, pipeline_id: store.activePipelineId, stage: 'Sourced', addedBy: user?.name || 'anonymous' });
      if (doc) store.addCandidate(doc);
      setNewCandidate({ name: '', email: '', linkedin: '', notes: '' });
      setShowAddCandidate(false);
      showToast('Candidate added!');
    } catch (e) { showToast(e.message, 'error'); }
  };

  const handleDeleteCandidate = async (id) => {
    if (!confirm('Remove this candidate?')) return;
    await deleteCandidate(id);
    store.removeCandidate(id);
    showToast('Removed');
  };

  const handleCreateMicrosite = async (candidate) => {
    const pipeline = store.getActivePipeline();
    try {
      const result = await createCandidateMicrosite(candidate, { title: pipeline?.role || 'Engineer', description: '', tags: [] }, null);
      showToast(`Microsite created: ${result.url}`);
      await updateCandidate(candidate.id, { micrositeUrl: result.url });
      store.updateCandidateLocal(candidate.id, { micrositeUrl: result.url });
    } catch (e) { showToast(e.message, 'error'); }
  };

  const handleSlackDigest = async () => {
    const pipeline = store.getActivePipeline();
    if (!slackTarget || !pipeline) return;
    try {
      const candidates = store.candidates.filter(c => c.pipeline_id === pipeline.id);
      const stats = { searches: 0, candidates: candidates.length, pipelines: store.pipelines.length, resumes: 0 };
      await sendDailyDigest(slackTarget, stats);
      showToast('Daily digest sent to Slack!');
    } catch (e) { showToast(e.message, 'error'); }
  };

  const onDragEnd = useCallback(async (result) => {
    if (!result.destination) return;
    const newStage = result.destination.droppableId;
    const candidateId = result.draggableId;
    const candidate = store.candidates.find(c => c.id === candidateId);
    const pipeline = store.getActivePipeline();

    store.moveCandidateStage(candidateId, newStage);
    try {
      await updateCandidate(candidateId, { stage: newStage });

      // Auto-notify Slack when moving to Interview/Offer/Hired
      if (NOTIFY_STAGES.includes(newStage) && pipeline?.slackChannel) {
        try {
          await sendCandidateAlert(pipeline.slackChannel, { ...candidate, stage: newStage }, pipeline);
        } catch (e) { console.debug('Slack notify failed:', e); }
      }
    } catch (e) { console.error(e); }
  }, [store]);

  const pipeline = store.getActivePipeline();
  const stages = pipeline?.stages || DEFAULT_STAGES;

  return (
    <div className="space-y-6">
      {/* Pipeline selector */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 overflow-x-auto">
          {store.pipelines.map(p => (
            <button key={p.id} onClick={() => store.setActivePipeline(p.id)} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${store.activePipelineId === p.id ? 'bg-primary-500 text-white' : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 hover:border-primary-400'}`}>
              {p.name}
              <button onClick={e => { e.stopPropagation(); handleDeletePipeline(p.id); }} className="ml-1 opacity-60 hover:opacity-100 hover:text-red-300">&times;</button>
            </button>
          ))}
          <button onClick={() => setShowNewPipeline(true)} className="px-4 py-2 rounded-xl text-sm font-medium border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-primary-400 text-gray-500 transition-colors">
            + New Pipeline
          </button>
        </div>
        {pipeline && (
          <div className="flex items-center gap-2">
            <button onClick={() => setShowSlackSettings(true)} className="px-3 py-2 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-xl text-sm font-medium hover:bg-purple-200 dark:hover:bg-purple-900/50">
              Slack
            </button>
            <button onClick={() => setShowAddCandidate(true)} className="px-4 py-2 bg-primary-500 text-white rounded-xl text-sm font-medium hover:bg-primary-600 shrink-0">
              + Add Candidate
            </button>
          </div>
        )}
      </div>

      {/* Kanban Board */}
      {pipeline ? (
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {stages.map(stage => {
              const cards = store.candidates.filter(c => c.pipeline_id === pipeline.id && c.stage === stage);
              return (
                <Droppable key={stage} droppableId={stage}>
                  {(provided, snapshot) => (
                    <div ref={provided.innerRef} {...provided.droppableProps} className={`w-72 shrink-0 rounded-xl border-2 p-3 min-h-[400px] transition-colors ${snapshot.isDraggingOver ? 'border-primary-400 bg-primary-50/50 dark:bg-primary-900/10' : STAGE_COLORS[stage] || 'border-gray-200'}`}>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-sm">{stage}</h3>
                        <span className="text-xs font-medium bg-white dark:bg-gray-800 px-2 py-0.5 rounded-full">{cards.length}</span>
                      </div>
                      <div className="space-y-2">
                        {cards.map((c, i) => (
                          <Draggable key={c.id} draggableId={c.id} index={i}>
                            {(prov, snap) => (
                              <div ref={prov.innerRef} {...prov.draggableProps} {...prov.dragHandleProps} className={`bg-white dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-700 shadow-sm group ${snap.isDragging ? 'shadow-lg ring-2 ring-primary-400' : ''}`}>
                                <div className="flex items-start justify-between">
                                  <div className="min-w-0">
                                    <p className="font-medium text-sm">{c.name}</p>
                                    {c.email && <p className="text-xs text-gray-500 mt-0.5 truncate">{c.email}</p>}
                                  </div>
                                  <button onClick={() => handleDeleteCandidate(c.id)} className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 text-xs transition-opacity shrink-0">✕</button>
                                </div>
                                {c.notes && <p className="text-xs text-gray-500 mt-2 line-clamp-2">{c.notes}</p>}
                                <div className="flex items-center gap-2 mt-2">
                                  {c.linkedin && <a href={c.linkedin} target="_blank" rel="noopener" onClick={e => e.stopPropagation()} className="text-xs text-blue-500 hover:underline">LinkedIn ↗</a>}
                                  {c.micrositeUrl && <a href={c.micrositeUrl} target="_blank" rel="noopener" onClick={e => e.stopPropagation()} className="text-xs text-primary-500 hover:underline">Microsite ↗</a>}
                                  {!c.micrositeUrl && (
                                    <button onClick={e => { e.stopPropagation(); handleCreateMicrosite(c); }} className="opacity-0 group-hover:opacity-100 text-xs text-purple-500 hover:text-purple-700 transition-opacity">
                                      Create Microsite
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    </div>
                  )}
                </Droppable>
              );
            })}
          </div>
        </DragDropContext>
      ) : (
        <div className="text-center py-20 text-gray-400">
          <p className="text-lg mb-2">No pipelines yet</p>
          <p className="text-sm">Create a pipeline to start tracking candidates.</p>
        </div>
      )}

      {/* New Pipeline Modal */}
      <Modal open={showNewPipeline} onClose={() => setShowNewPipeline(false)} title="New Pipeline">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Pipeline Name</label>
            <input value={newPipeline.name} onChange={e => setNewPipeline(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Senior Engineers Q1" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Role</label>
            <input value={newPipeline.role} onChange={e => setNewPipeline(p => ({ ...p, role: e.target.value }))} placeholder="e.g. Software Engineer" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Slack Channel (for notifications)</label>
            <input value={newPipeline.slackChannel} onChange={e => setNewPipeline(p => ({ ...p, slackChannel: e.target.value }))} placeholder="e.g. C1234567890 or #channel-name" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm" />
            <p className="text-xs text-gray-500 mt-1">Candidates will auto-notify this channel when moved to Interview/Offer/Hired</p>
          </div>
          <button onClick={handleCreatePipeline} className="w-full py-2.5 bg-primary-500 text-white rounded-xl font-medium hover:bg-primary-600">Create Pipeline</button>
        </div>
      </Modal>

      {/* Add Candidate Modal */}
      <Modal open={showAddCandidate} onClose={() => setShowAddCandidate(false)} title="Add Candidate">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Name *</label>
            <input value={newCandidate.name} onChange={e => setNewCandidate(c => ({ ...c, name: e.target.value }))} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input value={newCandidate.email} onChange={e => setNewCandidate(c => ({ ...c, email: e.target.value }))} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">LinkedIn URL</label>
            <input value={newCandidate.linkedin} onChange={e => setNewCandidate(c => ({ ...c, linkedin: e.target.value }))} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Notes</label>
            <textarea value={newCandidate.notes} onChange={e => setNewCandidate(c => ({ ...c, notes: e.target.value }))} rows={3} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm resize-none" />
          </div>
          <button onClick={handleAddCandidate} className="w-full py-2.5 bg-primary-500 text-white rounded-xl font-medium hover:bg-primary-600">Add Candidate</button>
        </div>
      </Modal>

      {/* Slack Settings Modal */}
      <Modal open={showSlackSettings} onClose={() => setShowSlackSettings(false)} title="Slack Integration">
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Configure Slack notifications for this pipeline. Candidates auto-notify when moved to Interview, Offer, or Hired stages.</p>
          <div>
            <label className="block text-sm font-medium mb-1">Slack Target (Channel ID or User ID)</label>
            <input value={slackTarget} onChange={e => setSlackTarget(e.target.value)} placeholder="e.g. C1234567890" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={handleSlackDigest} disabled={!slackTarget} className="flex-1 py-2.5 bg-purple-500 text-white rounded-xl font-medium hover:bg-purple-600 disabled:opacity-50">
              Send Pipeline Digest
            </button>
          </div>
          {pipeline?.slackChannel && (
            <p className="text-xs text-gray-500">Pipeline auto-notifies: {pipeline.slackChannel}</p>
          )}
        </div>
      </Modal>
    </div>
  );
}
