//Use this to create a cache instancce
export const cacheInstance = (maxsize = 1000, cacheName = ''): s48Cache => {
  console.debug(`@@@@ CORE: CACHE #########: New cache instance... ${cacheName}`)
  return new s48Cache(maxsize)
}

class s48Cache {
  maxSize: number
  size: number
  cache: { [key: string]: ListNode }
  list: LinkedList

  constructor(maxSize: number) {
    this.maxSize = maxSize || 100
    this.size = 0
    this.cache = {}
    this.list = new LinkedList()
  }

  get(key: string) {
    try {
      //console.log("s48Cache get", key)
      //console.log("s48Cache this.cache", this.cache)
      const node = this.cache[key]
      if (node) {
        //console.log("s48Cache found node", node)
        const { value, ttl } = node.value
        if (ttl === 0 || ttl > Date.now()) {
          this.list.moveToFront(node)
          return value
        } else {
          //console.log("s48Cache found node. TTLed out", node)
          this.delete(key)
        }
      }
      return undefined
    } catch (error) {
      console.debug(`@@@@CORE: LAYER ||| ERROR s48Cache.get`, error)
      throw new Error('LAYER ||| s48Cache get')
    }
  }

  set(key: string, value: any, ttl: number) {
    let node = this.cache[key]
    if (node) {
      node.value.value = value
      node.value.ttl = this.getExpiryTime(ttl)
      this.list.moveToFront(node)
    } else {
      const newNode = new ListNode(key, {
        value,
        ttl: this.getExpiryTime(ttl)
      })
      this.cache[key] = newNode
      this.list.addToFront(newNode)
      this.size++
    }

    if (this.size > this.maxSize) {
      const removed = this.list.removeLast()
      delete this.cache[removed.key]
      this.size--
    }
  }

  delete(key: string) {
    const node = this.cache[key]
    if (node) {
      this.list.remove(node)
      delete this.cache[key]
      this.size--
    }
  }

  clear() {
    this.cache = {}
    this.list = new LinkedList()
    this.size = 0
  }

  getExpiryTime(ttl: number) {
    return ttl === 0 ? 0 : Date.now() + ttl
  }
}

class LinkedList {
  head: ListNode | null
  tail: ListNode | null

  constructor() {
    this.head = null
    this.tail = null
  }

  addToFront(newNode: ListNode) {
    if (!this.head) {
      this.head = newNode
      this.tail = newNode
    } else {
      newNode.next = this.head
      this.head = newNode
    }
  }

  moveToFront(node: ListNode) {
    if (node === this.head) {
      return
    }

    let current = this.head
    while (current.next !== node) {
      current = current.next!
    }
    current.next = node.next
    node.next = this.head
    this.head = node
  }

  removeLast() {
    if (!this.head) {
      return null
    }

    if (this.head === this.tail) {
      const removed = this.head
      this.head = null
      this.tail = null
      return removed
    }

    let current = this.head
    while (current.next !== this.tail) {
      current = current.next!
    }

    const removed = this.tail
    current.next = null
    this.tail = current
    return removed
  }

  remove(node: ListNode) {
    if (!this.head) {
      return
    }

    if (this.head === node) {
      this.head = this.head.next
      return
    }

    let current = this.head
    while (current.next !== node) {
      current = current.next!
    }
    current.next = current.next!.next
  }
}

class ListNode {
  key: string
  value: { value: any; ttl: number }
  next: ListNode | null

  constructor(key: string, val: { value: any; ttl: number }) {
    this.key = key
    this.value = val
    this.next = null
  }
}
