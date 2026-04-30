
export const validateFiles = (fileStore, propMetadata, object) => {
  const messages = []
  let overallStatus = false
  // console.log("validateFiles", fileStore, propMetadata, object)
  const fileList = fileStore.fileLists[`${object.obId}|${propMetadata.key.toUpperCase()}`]
  //console.log("fieList", fileList)
  if (fileList) {
    const fileCount = fileList.length
    const rules = propMetadata.validation
    if (rules) {
      if (rules.minfiles) {
        if (fileCount < rules.minfiles.value) {
          messages.push(rules.minfiles.message)
        }
      }
    }
    overallStatus = messages.length < 1
    //console.log("FILES: Validation result", messages)
    return {
      messages: messages,
      overallStatus: overallStatus
    }
  } else {
    //console.log("FILES: Could not find file list for", propMetadata.key)
    return {
      messages: [],
      overallStatus: true
    }
  }
  //state.fileLists[fileListKey] so the file store is holding th files we see on the layout the fileListKey is
  //`${action.payload.obId}|${action.payload.fileGroup.toUpperCase()}`

}
