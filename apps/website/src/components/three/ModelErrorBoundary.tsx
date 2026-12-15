"use client";

import { Component, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** Shown instead of the 3D model when it cannot load. */
  fallback: ReactNode;
};

type State = { failed: boolean };

/**
 * Catches a failed 3D model load (for example, the file cannot be reached) and shows the fallback instead.
 * Without this, one missing model stops the whole page from rendering.
 */
export class ModelErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("3D model could not load; showing the fallback.", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
