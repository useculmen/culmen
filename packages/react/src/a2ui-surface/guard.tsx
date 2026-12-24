"use client";

import { Component, type ReactNode } from "react";

interface GuardProps {
  children: ReactNode;
}

interface GuardState {
  shown: ReactNode;
  hasFailed: boolean;
}

export class Guard extends Component<GuardProps, GuardState> {
  override state: GuardState = { shown: this.props.children, hasFailed: false };

  static getDerivedStateFromProps({ children }: GuardProps, { shown }: GuardState) {
    return children === shown ? null : { shown: children, hasFailed: false };
  }

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override componentDidCatch(error: unknown) {
    reportError(error);
  }

  override render() {
    return this.state.hasFailed ? null : this.props.children;
  }
}
