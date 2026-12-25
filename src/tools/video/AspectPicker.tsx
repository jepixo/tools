import React from 'react';

/** A small outline of a shape. */
export const Shape: React.FC<{ ratio: readonly [number, number]; size?: number; own?: boolean }> = ({ ratio: [w, h], size = 22, own }) => { const k = size / Math.max(w, h); return <i className="ms-shape" style={{ width: Math.max(6, w * k), height: Math.max(6, h * k), ...(own && { borderStyle: 'dashed' }) }} />; };
