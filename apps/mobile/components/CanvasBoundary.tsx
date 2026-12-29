import { Component, Fragment, type ReactNode } from "react";
import * as Sentry from "@sentry/react-native";

/**
 * Around a 3D canvas: a phone that gives no working GL context makes three.js throw as the canvas
 * mounts (Sentry PATRO-1V), which replaced the whole page with the error screen. The canvas is
 * mounted afresh once, which asks for a new context; if that fails too only the scene stays blank.
 */
export class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean; retried: boolean }> {
  state = { failed: false, retried: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    if (this.state.retried) Sentry.captureException(error);
    else this.setState({ failed: false, retried: true });
  }

  render() {
    return this.state.failed ? null : <Fragment key={String(this.state.retried)}>{this.props.children}</Fragment>;
  }
}
