//Used for general JSON editing - should recieve and pass back the JSOn
//It has no contextual knowledge of what its editing
//always pass in an object and it will pass back an object
//it handles all the parsing and stringifying
// Unified wrapper re-exporting the consolidated JSON editor (JSONInput2)
import UnifiedJSONEditor from 'src/s48/Admin/s48ViewsDynamic/components/UnifiedJSONEditor'

// Backwards compatible component signature: { object, setObject }
// object -> initial JSON object/string
// setObject -> callback with parsed object (if provided)
const JSONEditor = ({ object, setObject, ...rest }) => {
  const handleApply = (text, parsed) => {
    if (setObject) setObject(parsed)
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
