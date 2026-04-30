//Used for general JSON editing - should recieve and pass back the JSOn
//It has no contextual knowledge of what its editing
//always pass in an object and it will pass back an object
//it handles all the parsing and stringifying
import UnifiedJSONEditor from 'src/s48/Admin/s48ViewsDynamic/components/UnifiedJSONEditor'

const JSONEditor = ({ object, returnObject, ...rest }) => {
  const handleApply = (text, parsed) => {
    if (returnObject) returnObject(parsed)
  }
  return (
    <UnifiedJSONEditor
      value={typeof object === 'string' ? object : JSON.stringify(object ?? {}, null, 2)}
      onApplyJSON={handleApply}
      {...rest}
    />
  )
}

export default JSONEditor
