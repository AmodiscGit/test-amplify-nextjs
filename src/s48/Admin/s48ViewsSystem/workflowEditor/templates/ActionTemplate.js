import * as go from 'gojs'

export const ActionHTMLTemplate = new go.HTMLInfo({
  show: function (div, node) {
    div.style.position = 'absolute'
    div.style.backgroundColor = '#e0ffe0'
    div.style.border = '1px solid green'
    div.style.padding = '5px'
    div.innerHTML = `<div><strong>Action</strong>: ${node.data.text}</div>
                     <div><img src="${node.data.metaData?.icon || ''}" style="width:20px;height:20px;" /></div>`
    const pos = node.getDocumentPoint(go.Spot.TopLeft)
    div.style.left = pos.x + 'px'
    div.style.top = pos.y + 'px'
  },
  hide: function (div, node) {
    div.innerHTML = ''
  }
})
