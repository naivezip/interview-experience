(function (root) {
  'use strict';

  function cleanEmDash(text) {
    if (typeof text !== 'string' || !/[—―]/.test(text)) return text;
    return text
      .replace(/\s*[—―]{1,2}\s*/g, '，')
      .replace(/，([，。！？；：、）\)\]])/g, '$1')
      .replace(/([（\(\[])，/g, '$1');
  }

  function cleanStringArray(arr) {
    if (!Array.isArray(arr)) return arr;
    for (let i = 0; i < arr.length; i++) {
      if (typeof arr[i] === 'string') {
        arr[i] = cleanEmDash(arr[i]);
      }
    }
    return arr;
  }

  function getQuestionIndex() {
    if (!root._STUDY_TEACH_INDEX) {
      const idx = new Map();
      const list = Array.isArray(root.STUDY_QUESTIONS) ? root.STUDY_QUESTIONS : [];
      for (const q of list) {
        if (q && q.id) idx.set(q.id, q);
      }
      root._STUDY_TEACH_INDEX = idx;
    }
    return root._STUDY_TEACH_INDEX;
  }

  if (!(root.STUDY_TEACH_OVERLAY_IDS instanceof Set)) {
    root.STUDY_TEACH_OVERLAY_IDS = new Set();
  }

  root.STUDY_APPLY_TEACH_OVERLAY = function applyTeachOverlay(overlayMap) {
    if (!overlayMap || typeof overlayMap !== 'object') return;
    const byId = getQuestionIndex();
    for (const [id, patch] of Object.entries(overlayMap)) {
      const q = byId.get(id);
      if (!q || !patch || typeof patch !== 'object') continue;

      if (q.knowledgePoints && typeof patch.summary === 'string' && patch.summary.trim()) {
        q.knowledgePoints.summary = cleanEmDash(patch.summary.trim());
      }
      if (q.answer && typeof patch.directAnswer === 'string' && patch.directAnswer.trim()) {
        q.answer.directAnswer = cleanEmDash(patch.directAnswer.trim());
      }
      if (q.answer && Array.isArray(patch.steps) && patch.steps.length >= 2) {
        q.answer.steps = patch.steps.map(s => cleanEmDash(String(s).trim()));
      }

      // Normalize remaining prose fields on the card so runtime and validator see zero em-dashes
      if (typeof q.question === 'string') q.question = cleanEmDash(q.question);
      if (q.answer && typeof q.answer.example === 'string') {
        q.answer.example = cleanEmDash(q.answer.example);
      }
      if (q.knowledgePoints) {
        cleanStringArray(q.knowledgePoints.keyPoints);
        cleanStringArray(q.knowledgePoints.followUps);
        cleanStringArray(q.knowledgePoints.pitfalls);
      }

      q._teachRewritten = true;
      root.STUDY_TEACH_OVERLAY_IDS.add(id);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
