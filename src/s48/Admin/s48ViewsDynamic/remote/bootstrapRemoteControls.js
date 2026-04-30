// Development bootstrap for remote controls.
// Provides a minimal window.__resolveRemoteControl that returns components
// from the local ProjectComponents registry, so CUSTOMREMOTE can be tested
// without wiring Module Federation yet.

/* eslint-disable no-undef */

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  if (!window.__resolveRemoteControl) {
    window.__resolveRemoteControl = async name => {
      try {
        const mod = await import('src/moduleViews/ProjectComponents')
        const comp = mod?.ProjectComponents?.[name]
        if (comp) {
          console.info('[RemoteStub] resolving', name, 'from local ProjectComponents')
          return { default: comp }
        }
      } catch (e) {
        console.warn('[RemoteStub] failed to load local ProjectComponents for', name, e)
      }
      return null
    }
  }

  if (!window.__remoteControls) {
    // Optionally allow manual injection in dev console like:
    // window.__remoteControls = { MyComp: () => <div>Hi</div> }
    window.__remoteControls = {}
  }
}
