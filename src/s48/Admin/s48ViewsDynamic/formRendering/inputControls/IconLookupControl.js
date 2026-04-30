// You can find a list of all Tabler icons from Iconify by accessing their API or by browsing their icon set page. Iconify offers tools for extracting icon names directly, either via their Node.js JSON package (@iconify/json) or through browsing their online documentation.

// To create a label-value array from the Tabler icons, you can use the @iconify/json package in Node.js. Here’s how you can retrieve and format the icons:

// const { getIcons } = require('@iconify/json')
// const tablerIcons = await getIcons('tabler')

// const labelValueArray = Object.keys(tablerIcons).map(iconName => ({
//   label: iconName.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()), // Convert to Title Case
//   value: iconName
// }))
