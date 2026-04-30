//import { Storage, Auth } from 'aws-amplify'
//import { loadCoreClient } from 'src/s48/Core/s48CoreClient'
import { s48ReactClient } from 'src/s48/Core/s48Clients/s48ReactClient'
import { updateProcessor, addToFileUploadCount, fileComplete } from './fileStore'

export class FileStoreUploadProcessor {
  constructor(props = {}) {
    try {
      console.log(`FileStoreUploadProcessor constructor`, props)
      this.id = `${props.object.obId}|${props.propMetaData.key}`
      this.dispatch = props.dispatch
      this.object = props.object
      this.propMetaData = props.propMetaData
      this.fileGroup = props.propMetaData.key
      this.processingList = props?.files ?? []

      this.client = new s48ReactClient()
      console.log(`client loaded`, this.client)
      //this.completeList = []
    } catch (error) {
      console.error('Error constructing FileStoreUploadProcessor', error.message)
    }
  }

  startUpload = async () => {
    console.log('========= fileStoreProcessor startUpload', this.processingList)
    //let userLoggedIn = false
    // await Auth.currentAuthenticatedUser()
    //   .then(user => {
    //     userLoggedIn = true
    //     //console.log('FILEPROCESSOR: User is logged in: ', user)
    //   })
    //   .catch(err => {
    //     console.log('FILEPROCESSOR: User is not logged in: ', err)
    //   })
    var n = 0
    const fileGroup = this.fileGroup.replace(' ', '').toUpperCase()
    const listKey = `${this.object.obId}/${fileGroup}`

    // console.log(`this.processingList`, this.processingList)
    // try {
    this.dispatch(addToFileUploadCount({ obId: this.object.obId, count: 1 }))
    // } catch (error) {
    //   console.error(`this.dispatch(addToFileUploadCount...`, error.message)
    //   return
    // }

    for (const file of this.processingList) {
      await this.upload(file)
    }
    this.dispatch(addToFileUploadCount({ obId: this.object.obId, count: 0 }))

    this.processingList = []
    this.dispatch(updateProcessor({ processor: this }))
  }

  upload = async file => {
    console.log('>>>>> upload file:', file.path)
    try {
      const timeStamp = Date.now() //the timestamp makes this particular version unique... //thats all we need for file upload..
      const fileKeyName = `${timeStamp}-${file.name.replace(/[^a-zA-Z0-9.]/g, '').replace(/\s+/g, '')}`
      const fileKeyNameLowered = fileKeyName.toLowerCase()
      const fileGroup = this.fileGroup.replace(' ', '').toUpperCase()
      const listKey = `${this.object.obId}|${fileGroup}`
      const key = `${this.object.obId}/${fileGroup}/${fileKeyNameLowered}`
      file['key'] = key
      file['group'] = fileGroup
      file['parentId'] = this.object.obId

      const uploadResult = await this.client.files.uploadFileRaw(key, file) //NEW AMPLIFY v67
      //const uploadResult = await Storage.put(key, file, { contentType: file.type });
      console.log(`>>>> Upload done`, uploadResult)
      const index = this.processingList.findIndex(fileItem => fileItem.name === file.name)
      // if (index !== -1) {
      //   this.processingList[index]['COMPLETE'] = 'true';
      // }

      this.dispatch(fileComplete({ obId: this.object.obId, listKey: listKey, fileInfo: file }))
      //this.completeList.push(file)
      //console.log(`>>>> processList`, this.processingList)
      //console.log(`>>>> completeList`, this.completeList)
      this.dispatch(updateProcessor({ processor: this }))
    } catch (error) {
      console.error('Error uploading file', error)
    }
  }

  get isUploading() {
    return this.processingList.length > 0
  }
}

export default FileStoreUploadProcessor
