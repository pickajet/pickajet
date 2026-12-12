// Renders a converted design tree with the values returned by the page's logic.
// Placeholders {{name}} are looked up in the values; <sc-if> shows its children when its value is truthy;
// <sc-for list as> repeats its children for each item.
import React from 'react';
import { Slot } from './slots';

const VOID = new Set(['input', 'img', 'br', 'hr', 'meta', 'link', 'source', 'area', 'col', 'embed', 'track', 'wbr']);
const FORM = new Set(['input', 'textarea', 'select']);
const HOLE = /\{\{([^}]*)\}\}/g;
const ONLY_HOLE = /^\s*\{\{([^}]*)\}\}\s*$/;

function lookup(expr, scope) {
  const e = expr.trim();
  if (e === 'true') return true;
  if (e === 'false') return false;
  if (e === 'null' || e === '') return null;
  if (/^-?\d+(\.\d+)?$/.test(e)) return Number(e);
  if (/^(['"]).*\1$/.test(e)) return e.slice(1, -1);
  let v = scope;
  for (const part of e.split('.')) {
    if (v === null || v === undefined) return undefined;
    v = v[part];
  }
  return v;
}

function interpolate(str, scope) {
  if (typeof str !== 'string') return str;
  const only = str.match(ONLY_HOLE);
  if (only) return lookup(only[1], scope);
  if (!str.includes('{{')) return str;
  return str.replace(HOLE, (_, e) => {
    const v = lookup(e, scope);
    return v === null || v === undefined || v === false ? '' : String(v);
  });
}

function splitDecls(s) {
  const out = []; let depth = 0; let cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ';' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

function parseStyle(s) {
  const obj = {};
  for (const decl of splitDecls(s)) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    let prop = decl.slice(0, i).trim();
    const val = decl.slice(i + 1).trim();
    if (!prop) continue;
    if (!prop.startsWith('--')) {
      const vendor = prop.startsWith('-');
      prop = prop.replace(/^-/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      if (vendor && !prop.startsWith('ms')) prop = prop[0].toUpperCase() + prop.slice(1);
    }
    obj[prop] = val;
  }
  return obj;
}

export function renderNodes(nodes, scope, keyPrefix = '') {
  const out = [];
  nodes.forEach((n, i) => {
    const key = keyPrefix + i;
    if (typeof n === 'string') {
      const v = interpolate(n, scope);
      if (v !== null && v !== undefined && v !== false) out.push(typeof v === 'object' ? '' : String(v));
      return;
    }
    const [tag, attrs, children] = n;
    if (tag === 'pj-slot') { out.push(<Slot key={key} name={attrs.name} />); return; }
    if (tag === 'sc-if') {
      if (interpolate(attrs.value, scope)) out.push(<React.Fragment key={key}>{renderNodes(children, scope, key + '.')}</React.Fragment>);
      return;
    }
    if (tag === 'sc-for') {
      const list = interpolate(attrs.list, scope) || [];
      const name = attrs.as || 'item';
      list.forEach((item, j) => {
        const child = Object.create(scope);
        child[name] = item;
        out.push(<React.Fragment key={key + ':' + j}>{renderNodes(children, child, key + ':' + j + '.')}</React.Fragment>);
      });
      return;
    }
    const props = { key };
    for (const [k, raw] of Object.entries(attrs)) {
      let v = interpolate(raw, scope);
      if (k === 'style') { if (typeof v === 'string') v = parseStyle(v); }
      else if (/^on[A-Z]/.test(k)) { if (typeof v !== 'function') continue; }
      else if (v === undefined || v === null) continue;
      else if (typeof v === 'number') v = String(v);
      props[k] = v;
    }
    if (FORM.has(tag)) {
      if (props.onInput && !props.onChange) { props.onChange = props.onInput; delete props.onInput; }
      if (tag === 'textarea' && children.length) {
        props.value = String(interpolate(children.join(''), scope) ?? '');
      }
      if ('value' in props && !props.onChange) { props.defaultValue = props.value; delete props.value; }
    }
    if (VOID.has(tag) || tag === 'textarea') out.push(React.createElement(tag, props));
    else out.push(React.createElement(tag, props, ...renderNodes(children, scope, key + '.')));
  });
  return out;
}
