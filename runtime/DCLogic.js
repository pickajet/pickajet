'use client';
import React from 'react';
import { renderNodes } from './render';

// Base class for each page's logic: subclasses set this.state and return values from renderVals().
export default class DCLogic extends React.Component {
  renderVals() { return {}; }
  render() {
    const vals = this.renderVals() || {};
    return <>{renderNodes(this.props.tree, vals)}</>;
  }
}
