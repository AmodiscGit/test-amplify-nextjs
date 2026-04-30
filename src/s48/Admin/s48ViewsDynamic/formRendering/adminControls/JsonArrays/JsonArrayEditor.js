// import React, { useState } from 'react'
// import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd'

// const initialItems = [
//   { id: 'item-1', text: 'Box 1' },
//   { id: 'item-2', text: 'Box 2' },
//   { id: 'item-3', text: 'Box 3' }
// ]

// const reorder = (list, startIndex, endIndex) => {
//   const result = Array.from(list)
//   const [removed] = result.splice(startIndex, 1)
//   result.splice(endIndex, 0, removed)
//   return result
// }

// const App = ({ renderBoxContent }) => {
//   const [items, setItems] = useState(initialItems)

//   const onDragEnd = (result) => {
//     if (!result.destination) return

//     const newItems = reorder(
//       items,
//       result.source.index,
//       result.destination.index
//     )

//     setItems(newItems)
//   }

//   const updateItem = (index, newText) => {
//     const newItems = [...items]
//     newItems[index].text = newText
//     setItems(newItems)
//   }

//   return (
//     <DragDropContext onDragEnd={onDragEnd}>
//       <Droppable droppableId="droppable">
//         {(provided) => (
//           <div {...provided.droppableProps} ref={provided.innerRef}>
//             {items.map((item, index) => (
//               <Draggable key={item.id} draggableId={item.id} index={index}>
//                 {(provided) => (
//                   <div
//                     ref={provided.innerRef}
//                     {...provided.draggableProps}
//                     {...provided.dragHandleProps}
//                     style={{
//                       ...provided.draggableProps.style,
//                       border: '1px solid lightgray',
//                       padding: 8,
//                       marginBottom: 8,
//                       backgroundColor: 'white',
//                       cursor: 'move'
//                     }}
//                   >
//                     {renderBoxContent(item, index, updateItem)}
//                   </div>
//                 )}
//               </Draggable>
//             ))}
//             {provided.placeholder}
//           </div>
//         )}
//       </Droppable>
//     </DragDropContext>
//   )
// }

// export default App
