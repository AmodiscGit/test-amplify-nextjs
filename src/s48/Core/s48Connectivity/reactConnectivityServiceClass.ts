type ConnectionChangeCallback = (isConnected: boolean) => void

class ConnectivityService {
  private isConnected: boolean | null
  private onConnectionChange: ConnectionChangeCallback
  private unsubscribe: (() => void) | null = null

  constructor(onConnectionChange: ConnectionChangeCallback) {
    this.isConnected = navigator.onLine
    this.onConnectionChange = onConnectionChange

    this.startWebMonitoring()
  }

  private startWebMonitoring() {
    const updateOnlineStatus = () => {
      const online = navigator.onLine
      if (online !== this.isConnected) {
        this.isConnected = online
        this.onConnectionChange(this.isConnected)
      }
    }

    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)

    this.unsubscribe = () => {
      window.removeEventListener('online', updateOnlineStatus)
      window.removeEventListener('offline', updateOnlineStatus)
    }
  }

  stopMonitoring() {
    if (this.unsubscribe) {
      this.unsubscribe()
    }
  }

  getConnectionStatus(): boolean | null {
    return this.isConnected
  }
}

export default ConnectivityService
