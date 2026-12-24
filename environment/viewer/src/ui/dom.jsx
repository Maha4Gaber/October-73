/** Small DOM helpers for the Environment Lab panel (no framework). */

export function h(tag, attributes = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) continue
    if (key === 'class') node.className = value
    else if (key === 'text') node.textContent = value
    else if (key.startsWith('on')) node.addEventListener(key.slice(2).toLowerCase(), value)
    else if (key === 'dataset') Object.assign(node.dataset, value)
    else node.setAttribute(key, value === true ? '' : value)
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue
    node.append(child instanceof globalThis.Node ? child : document.createTextNode(String(child)))
  }
  return node
}

export function clear(node) {
  node.replaceChildren()
  return node
}

export function section(title, { open = false, id } = {}) {
  const body = h('div', { class: 'section-body' })
  const details = h('details', { id, open }, h('summary', { text: title }), body)
  return { element: details, body }
}

let counter = 0
export function uid(prefix) {
  counter += 1
  return `${prefix}-${counter}`
}

export function select(label, options, value, onChange, { hint } = {}) {
  const id = uid('select')
  const control = h('select', { id, onChange: (event) => onChange(event.target.value) })
  const setOptions = (items, selected) => {
    clear(control)
    for (const item of items) {
      control.append(h('option', { value: item.value, text: item.label, disabled: item.disabled,
        title: item.title }))
    }
    if (selected !== undefined) control.value = selected
  }
  setOptions(options, value)
  const element = h('div', { class: 'field' }, h('label', { for: id, text: label }), control,
    hint ? h('p', { class: 'hint', text: hint }) : null)
  return { element, control, setOptions, get value() { return control.value }, set value(v) { control.value = v } }
}

export function slider(label, { min, max, step, value, format = (v) => v.toFixed(2) }, onInput) {
  const id = uid('range')
  const output = h('output', { text: format(value) })
  const control = h('input', { id, type: 'range', min, max, step, value,
    onInput: (event) => {
      const next = Number(event.target.value)
      output.textContent = format(next)
      onInput(next)
    } })
  const element = h('div', { class: 'field' }, h('label', { for: id }, label, output), control)
  return {
    element, control,
    get value() { return Number(control.value) },
    set value(next) { control.value = next; output.textContent = format(Number(control.value)) },
  }
}

export function checkbox(label, checked, onChange, { title } = {}) {
  const control = h('input', { type: 'checkbox', onChange: (event) => onChange(event.target.checked) })
  control.checked = checked
  const element = h('label', { class: 'check', title }, control, ` ${label}`)
  return { element, control, get checked() { return control.checked },
    set checked(value) { control.checked = value } }
}

export function button(label, onClick, { secondary = false, title } = {}) {
  return h('button', { type: 'button', class: secondary ? 'secondary' : '', text: label, title, onClick })
}

export function numberField(label, value, { step = 'any' } = {}) {
  const id = uid('number')
  const control = h('input', { id, type: 'number', step, value })
  return { element: h('div', { class: 'field half' }, h('label', { for: id, text: label }), control), control,
    get value() { return control.value.trim() === '' ? NaN : Number(control.value) },
    set value(next) { control.value = next } }
}

export function table(headers, rows) {
  return h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, headers.map((text) => h('th', { text })))),
    h('tbody', {}, rows.map((row) => h('tr', {}, row.map((cell) =>
      h('td', {}, cell instanceof globalThis.Node ? cell : String(cell)))))))
}
