import { Component, type ReactNode } from "react";
import { ErrorState } from "@/components/ErrorState";

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <ErrorState />;
    }
    return this.props.children;
  }
}
