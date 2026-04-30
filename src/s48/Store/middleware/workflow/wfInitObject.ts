//// filepath: /e:/Git/AndusiaV2/src/s48/Admin/s48Middleware/workflow/wfInitObject.ts
export interface s48PropInterface {
  key: string
  value: any
  type: string
}

export interface wfInitObjectInterface {
  obId: string
  props: s48PropInterface[]
  setProperty(key: string, value: any, type?: string): void
  propsAsString(): string
}

class WfInitObject implements wfInitObjectInterface {
  public obId: string
  public props: s48PropInterface[]

  constructor(obId: string, props: s48PropInterface[] = []) {
    this.obId = obId
    this.props = props
  }

  /**
   * Sets a property value.
   * If the key exists in the dynamic props, update it.
   * Otherwise, add a new prop.
   */
  public setProperty(key: string, value: any, type: string = 'STR'): void {
    if (!key || value == null) {
      return
    }
    const existing = this.props.find(prop => prop.key === key)
    if (existing) {
      existing.value = value
      existing.type = type
    } else {
      this.props.push({ key, value, type })
    }
  }

  /**
   * Returns a string representation of the props.
   */
  public propsAsString(): string {
    try {
      const result = JSON.stringify(this.props)
        .replace(/"key":/g, 'key:')
        .replace(/"value":/g, 'value:')
        .replace(/"type":/g, 'type:')
      return result
    } catch (error) {
      console.error(`Could not JSON.stringify wfInitObject props`, error)
      return ''
    }
  }
}

// Create a Proxy handler that adds dynamic getter and setter
const wfInitObjectHandler: ProxyHandler<WfInitObject> = {
  get(target, property, receiver) {
    // If the property exists on the instance, return it
    if (property in target) {
      return Reflect.get(target, property, receiver)
    }
    // Otherwise, try to get dynamic property from props array.
    if (typeof property === 'string') {
      const propObj = target.props.find(prop => prop.key === property)
      if (propObj) {
        return propObj.value
      }
    }
    return undefined
  },
  set(target, property, value, receiver) {
    // For base properties, use the default setter.
    if (property in target) {
      return Reflect.set(target, property, value, receiver)
    }
    // Otherwise, treat the property as dynamic; use setProperty.
    if (typeof property === 'string') {
      target.setProperty(property, value)
      return true
    }
    return false
  }
}

/**
 * Factory function to create a new wfInitObject wrapped with a Proxy.
 */
export const createWfInitObject = (obId: string, props: s48PropInterface[] = []): wfInitObjectInterface => {
  const instance = new WfInitObject(obId, props)
  return new Proxy(instance, wfInitObjectHandler)
}
