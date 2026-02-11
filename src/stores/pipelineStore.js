import { create } from 'zustand';

export const DEFAULT_STAGES = ['Sourced', 'Contacted', 'Screening', 'Interview', 'Offer', 'Hired'];

export const usePipelineStore = create((set, get) => ({
  pipelines: [],
  candidates: [],
  activePipelineId: null,

  setPipelines: (p) => set({ pipelines: p }),
  setCandidates: (c) => set({ candidates: c }),
  setActivePipeline: (id) => set({ activePipelineId: id }),

  getActivePipeline: () => {
    const { pipelines, activePipelineId } = get();
    return pipelines.find(p => p.id === activePipelineId) || null;
  },

  getCandidatesForStage: (pipelineId, stage) =>
    get().candidates.filter(c => c.pipeline_id === pipelineId && c.stage === stage),

  addPipeline: (p) => set(s => ({ pipelines: [p, ...s.pipelines] })),

  updatePipelineLocal: (id, updates) => set(s => ({
    pipelines: s.pipelines.map(p => p.id === id ? { ...p, ...updates } : p),
  })),

  removePipeline: (id) => set(s => ({
    pipelines: s.pipelines.filter(p => p.id !== id),
    candidates: s.candidates.filter(c => c.pipeline_id !== id),
  })),

  addCandidate: (c) => set(s => ({ candidates: [c, ...s.candidates] })),

  updateCandidateLocal: (id, updates) => set(s => ({
    candidates: s.candidates.map(c => c.id === id ? { ...c, ...updates } : c),
  })),

  removeCandidate: (id) => set(s => ({
    candidates: s.candidates.filter(c => c.id !== id),
  })),

  moveCandidateStage: (id, stage) => set(s => ({
    candidates: s.candidates.map(c => c.id === id ? { ...c, stage } : c),
  })),
}));
