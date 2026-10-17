export function createLessonState(scenes, reducedMotion = false) {
  return {
    scenes,
    reducedMotion,
    sceneIndex: 0,
    elapsed: 0,
    playing: false,
    complete: false,
    completedCheckpoints: [],
  };
}

export function lessonReducer(state, action) {
  const finalIndex = state.scenes.length - 1;
  const scene = state.scenes[state.sceneIndex];
  const checkpointComplete = !scene?.checkpoint || state.completedCheckpoints.includes(scene.id);

  switch (action.type) {
    case 'play':
      if (state.complete) return state;
      return { ...state, playing: !state.reducedMotion };
    case 'pause': return { ...state, playing: false };
    case 'previous': return { ...state, sceneIndex: Math.max(0, state.sceneIndex - 1), elapsed: 0, playing: false, complete: false };
    case 'next':
      if (!checkpointComplete || state.sceneIndex >= finalIndex) return state;
      return { ...state, sceneIndex: state.sceneIndex + 1, elapsed: 0, playing: false, complete: false };
    case 'completeCheckpoint':
      if (!scene?.checkpoint || checkpointComplete) return state;
      return { ...state, completedCheckpoints: [...state.completedCheckpoints, scene.id] };
    case 'tick': {
      if (!state.playing || state.reducedMotion || state.complete) return { ...state, playing: state.reducedMotion ? false : state.playing };
      let sceneIndex = state.sceneIndex;
      let elapsed = state.elapsed + Math.max(0, action.elapsed ?? 0);
      let playing = true;
      let complete = false;

      while (elapsed >= state.scenes[sceneIndex].duration) {
        const active = state.scenes[sceneIndex];
        if (active.checkpoint && !state.completedCheckpoints.includes(active.id)) {
          playing = false;
          elapsed = Math.min(elapsed, active.duration);
          break;
        }
        elapsed -= active.duration;
        if (sceneIndex >= finalIndex) {
          elapsed = active.duration;
          playing = false;
          complete = true;
          break;
        }
        sceneIndex += 1;
        if (state.scenes[sceneIndex].checkpoint && !state.completedCheckpoints.includes(state.scenes[sceneIndex].id)) {
          playing = false;
          break;
        }
      }
      return { ...state, sceneIndex, elapsed, playing, complete };
    }
    case 'replay': return createLessonState(state.scenes, state.reducedMotion);
    default: return state;
  }
}
