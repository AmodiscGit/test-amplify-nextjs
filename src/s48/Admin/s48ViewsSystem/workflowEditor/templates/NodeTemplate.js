import * as go from 'gojs'

export const NodeHTMLTemplate = new go.HTMLInfo({
  show: function (div, node) {
    div.style.position = 'absolute'
    div.style.backgroundColor = '#f0f0ff'
    div.style.border = '1px solid blue'
    div.style.padding = '5px'
    div.innerHTML = `<div><strong>Node</strong>: ${node.data.text}</div>
                     <div><img src="${node.data.metaData?.icon || ''}" style="width:20px;height:20px;" /></div>`
    const pos = node.getDocumentPoint(go.Spot.TopLeft)
    div.style.left = pos.x + 'px'
    div.style.top = pos.y + 'px'
  },
  hide: function (div, node) {
    div.innerHTML = ''
  }
})
