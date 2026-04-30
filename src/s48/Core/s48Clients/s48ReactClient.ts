import * as gqlAPI from '../s48GQL/gqlAPI'
import { FileManager } from './clientClasses/FileManager'

export class s48ReactClient {
  API: typeof gqlAPI
  files: FileManager
  constructor() {
    this.API = gqlAPI
    this.files = new FileManager()
  }
}
