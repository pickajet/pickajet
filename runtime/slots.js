'use client';
// A <pj-slot name="..."> in a converted design is filled by the matching component in components/slots,
// with the data the page's server code loaded for it (see lib/posts.js).
import { createContext, useContext } from 'react';
import { SLOT_COMPONENTS } from '../components/slots';

export const SlotData = createContext({});

export function Slot({ name }) {
  const data = useContext(SlotData);
  const C = SLOT_COMPONENTS[name];
  return C ? <C {...(data[name] || {})} /> : null;
}
