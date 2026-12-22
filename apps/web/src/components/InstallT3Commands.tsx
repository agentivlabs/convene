import { T } from "gt-react";
import { cn } from "~/lib/utils";

import { CommandBlock } from "./CommandBlock";

/**
 * Setup steps for another computer: install Convene from source, then run `command`.
 */
export function InstallT3Commands({
  command,
  className,
}: {
  readonly command: string;
  readonly className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-xs text-muted-foreground">
        <T>Install Convene from source on the remote host (see github.com/agentivlabs/convene):</T>
      </p>
      <CommandBlock command="git clone https://github.com/agentivlabs/convene.git && cd convene && vp i && vp run build" />
      <p className="text-xs text-muted-foreground">
        <T>Then</T>
      </p>
      <CommandBlock command={command} />
      <p className="text-xs text-muted-foreground">
        <T>
          Skip the install if Convene is already installed on that host. If{" "}
          <code className="font-mono">convene</code> is not found on PATH, add{" "}
          <code className="font-mono">~/.local/bin</code> to your PATH or run the built server
          directly.
        </T>
      </p>
    </div>
  );
}
