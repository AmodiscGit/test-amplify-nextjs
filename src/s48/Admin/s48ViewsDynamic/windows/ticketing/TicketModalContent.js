// import { useEffect, useRef } from 'react'
// import { TextField, Button } from '@mui/material'
// import { useObject, useLists } from 'src/s48/Admin/s48Hooks/appHooks'
// const TicketModalContent = props => {
//   const { targetId, nodeId, ticketObId, selectedCategory, selectedSubCategory, closeModal } = props
//   //const node = useObject(nodeId)
//   const target = useObject(targetId)
//   const ticket = useObject(ticketObId)

//   const childList = useLists({ listType: 'parentLists', primaryKey: targetId, callerDebug: 'TicketModalContent' })
//   const ticketConfig = useRef(null)
//   const _count = useRef(null)

//   // useEffect(() => {
//   //   if (node) {
//   //     ticketConfig.current = node?.supportsubjects
//   //   }
//   // }, [node])

//   useEffect(() => {
//     if (!_count.current === null) {
//       const _tickets = childList?.objects.filter(item => item.nameSpace === 'S48.SYS.TICKET')
//       _count.current = _tickets?.length ?? 0
//     }
//   }, [])

//   // useEffect(() => {
//   //   console.log(`TicketModalContent ticketObId`, ticketObId)
//   //   console.log(`TicketModalContent ticket`, ticket)
//   // }, [ticketObId])

//   // useEffect(() => {
//   //   console.log(`TicketModalContent target`, target)
//   // }, [targetId])

//   const handleChange = e => {
//     const { name, value } = e.target
//     console.log(`handleChange`, name, value)
//     ticket[name] = value
//   }

//   const handleSave = async () => {
//     // const existingCount = target?.s48openticketcount ?? 0
//     // const ticketCount = +existingCount + 1
//     target.s48openticketcount = _count.current + 1
//     //console.log(`Save ticket count`, ticketCount)
//     await target.save()
//     try {
//       ticket.siloA = nodeId
//     } catch (e) {
//       console.error(`Error setting siloA`, e)
//     }

//     await ticket.save()
//     closeModal()
//   }

//   return (
//     <>
//       <div>
//         <TextField name='notes' onChange={handleChange} value={ticket?.notes ?? ''} />{' '}
//         {/* <TextField name='siloA' onChange={handleChange} value={ticket?.siloA ?? ''} />{' '} */}
//         <Button onClick={handleSave}>Save</Button>
//       </div>
//     </>
//   )
// }

// export default TicketModalContent
