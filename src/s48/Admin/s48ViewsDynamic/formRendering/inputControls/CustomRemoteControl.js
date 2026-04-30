import React, { useEffect, useState } from 'react'
import { ProjectComponents } from 'src/moduleViews/ProjectComponents'

// Client-side only control that attempts to render a component sourced from a remote registry or resolver.
// Resolution order:
// 1) window.__remoteControls[name] (synchronous registry)
// 2) await window.__resolveRemoteControl(name) (async resolver returning a component)
// 3) Optional safety fallback to local ProjectComponents[name] (kept behind a flag)
// If none resolve, renders null.

const ENABLE_LOCAL_FALLBACK = false // keep isolated from existing 'CUSTOM' behavior by default

const CustomRemoteControl = props => {
  const { prop } = props
  const componentName = prop?.remoteName || prop?.key
  const [ResolvedComp, setResolvedComp] = useState(null)

  useEffect(() => {
    let isMounted = true
    setResolvedComp(null)

    if (typeof window === 'undefined') return
    const registry = window.__remoteControls || null
    const resolver = window.__resolveRemoteControl || null

    // 1) Try synchronous registry first
    const syncHit = registry && registry[componentName]
    if (syncHit) {
      setResolvedComp(() => syncHit)
      return
    }

    // 2) Try async resolver if present
    if (typeof resolver === 'function') {
      Promise.resolve(resolver(componentName))
        .then(modOrComp => {
          if (!isMounted) return
          // Support either a component or a module with default
          const comp = modOrComp?.default || modOrComp
          if (typeof comp === 'function') setResolvedComp(() => comp)
          else if (ENABLE_LOCAL_FALLBACK && ProjectComponents[componentName])
            setResolvedComp(() => ProjectComponents[componentName])
        })
        .catch(() => {
          if (!isMounted) return
          if (ENABLE_LOCAL_FALLBACK && ProjectComponents[componentName])
            setResolvedComp(() => ProjectComponents[componentName])
        })
      return
    }

    // 3) Optional local fallback
    if (ENABLE_LOCAL_FALLBACK && ProjectComponents[componentName]) {
      setResolvedComp(() => ProjectComponents[componentName])
    }

    return () => {
      isMounted = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prop?.remoteName, prop?.key])

  if (!componentName) return null
  if (!ResolvedComp) return null
  return React.createElement(ResolvedComp, props)
}

export default CustomRemoteControl
