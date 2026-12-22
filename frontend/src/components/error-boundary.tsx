import { Component, type ErrorInfo, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { PublicChrome } from "@/components/layouts/public-layout";
import { ServerErrorPage } from "@/pages/server-error-page";

interface Props {
  children: ReactNode;
  /** When this value changes, the boundary clears its error. Pass the current pathname. */
  resetKey: string;
}

interface State {
  hasError: boolean;
  /** Bumped by Try again so the failing subtree is re-mounted from scratch. */
  attempt: number;
}

class Boundary extends Component<Props, State> {
  state: State = { hasError: false, attempt: 0 };

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled render error", error, info.componentStack);
  }

  componentDidUpdate(previous: Props) {
    if (this.state.hasError && previous.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <PublicChrome>
          <ServerErrorPage onRetry={() => this.setState((s) => ({ hasError: false, attempt: s.attempt + 1 }))} />
        </PublicChrome>
      );
    }
    return (
      <div key={this.state.attempt} className="contents">
        {this.props.children}
      </div>
    );
  }
}

/** Shows the 500 page when a page throws while rendering. Clears itself on navigation. Must sit inside the router. */
export function ErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <Boundary resetKey={pathname}>{children}</Boundary>;
}
