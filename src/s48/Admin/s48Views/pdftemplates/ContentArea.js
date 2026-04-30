import React, { useState } from 'react'
import { Container } from '@mui/material'
import { mockTemplate } from './mockTemplate'

export const ContentArea = (props) => {
  const [template, setTemplate] = useState(mockTemplate.template)

  // Utility function to parse styles
  const parseStyle = (style) => {
    const parsedStyle = {}
    if (style.font) parsedStyle.fontFamily = style.font
    if (style.size) parsedStyle.fontSize = `${style.size}px`
    if (style.alignment === 'center') parsedStyle.textAlign = 'center'
    if (style.alignment === 'left') parsedStyle.textAlign = 'left'
    if (style.indent) parsedStyle.marginLeft = `${style.indent}px`
    if (style.marginTop) parsedStyle.marginTop = `${style.marginTop}px`
    if (style.marginBottom) parsedStyle.marginBottom = `${style.marginBottom}px`
    if (style.newLine) parsedStyle.display = 'block'
    return parsedStyle
  }

  const ContentBlock = ({ contentBlock }) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', width: '100%' }}>
      {contentBlock.map((block, index) => (
        <div
          key={index}
          style={{
            flexBasis: `${(block.colSpan ? block.colSpan / 12 : 1) * 100}%`,
            borderRight: block.borders ? `${block.borders.right.weight}px solid rgba(${block.borders.right.color.join(',')})` : 'none',
            padding: '5px',
            boxSizing: 'border-box'
          }}
        >
          {block.contentsArray.map((content, idx) => (
            <span key={idx} style={parseStyle(content)}>
              {content.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  )

  const Row = ({ row }) => {
    if (row.contentBlock) {
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            marginBottom: row.marginBottom || 0,
            height: row.height ? `${row.height}px` : 'auto',
            borderBottom: row.border ? '1px solid #000' : 'none'
          }}
        >
          <ContentBlock contentBlock={row.contentBlock} />
        </div>
      )
    }

    if (row.layoutColumns) {
      return (
        <div style={{ display: 'flex', marginBottom: row.marginBottom || 0, height: row.height ? `${row.height}px` : 'auto' }}>
          {row.layoutColumns.map((col, index) => (
            <div key={index} style={{ flexBasis: `${(col.colspan ? col.colspan / 12 : 1) * 100}%`, boxSizing: 'border-box' }}>
              {col.rows.map((subRow, idx) => (
                <Row key={idx} row={subRow} />
              ))}
            </div>
          ))}
        </div>
      )
    }

    return null
  }

  const Page = ({ page }) => (
    <div
      style={{
        border: '1px solid #000',
        padding: '20px',
        marginBottom: '20px',
        width: '595px',
        height: '842px',
        boxSizing: 'border-box'
      }}
    >
      {page.rows.map((row, index) => (
        <Row key={index} row={row} />
      ))}
    </div>
  )

  const PDFPreview = ({ template }) => (
    <div>
      {template.pages.map((page, index) => (
        <Page key={index} page={page} />
      ))}
    </div>
  )

  return (
    <Container>
      <PDFPreview template={template} />
    </Container>
  )
}

export default ContentArea
