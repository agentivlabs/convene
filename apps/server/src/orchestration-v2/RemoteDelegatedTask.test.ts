import { assert, it } from "@effect/vitest";
import {
  CommandId,
  EnvironmentId,
  EventId,
  MessageId,
  NodeId,
  type OrchestrationV2DelegatedFrom,
  ProjectId,
  ProviderDriverKind,
  ProviderInstanceId,
  ProviderThreadId,
  ProviderTurnId,
  RunId,
  ThreadId,
} from "@t3tools/contracts";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Stream from "effect/Stream";

import { CodexProviderCapabilities } from "./Adapters/CodexAdapterSupport.ts";
import * as EffectOutbox from "./EffectOutbox.ts";
import * as EventSink from "./EventSink.ts";
import * as Orchestrator from "./Orchestrator.ts";
import type * as ProviderAdapter from "@t3tools/provider-core/server/ProviderAdapter";
import * as ProjectionStore from "./ProjectionStore.ts";
import * as ProviderAdapterRegistry from "./ProviderAdapterRegistry.ts";
import * as ProviderContinuationRequests from "@t3tools/provider-core/server/ProviderContinuationRequests";
import * as ProviderReplayHarness from "../../testkit/ProviderReplayHarness.ts";
import * as SqlitePersistence from "../persistence/Sqlite.ts";

// A delegated task whose child runs in a linked environment is recorded on
// its parent without a child thread here, and completing it wakes the parent
// the way a local child's result does.

const instanceId = ProviderInstanceId.make("codex");
const driver = ProviderDriverKind.make("codex");
const modelSelection = { instanceId, model: "gpt-5.4" };
const adapter = {
  instanceId,
  driver,
  getCapabilities: () => Effect.succeed(CodexProviderCapabilities),
  planSelectionTransition: () => Effect.succeed({ type: "apply_on_next_turn" as const }),
  openSession: () => Effect.die("No provider process needed for delegated task records"),
} as ProviderAdapter.ProviderAdapter["Service"];

/** Every parent wake the orchestrator offers, for the tests to read. */
class Offers extends Context.Service<
  Offers,
  Ref.Ref<ReadonlyArray<ProviderContinuationRequests.ProviderContinuationRequest>>
>()("t3/orchestration-v2/RemoteDelegatedTask.test/Offers") {}
const layerOffers = Layer.effect(
  Offers,
  Ref.make<ReadonlyArray<ProviderContinuationRequests.ProviderContinuationRequest>>([]),
);
const layerDatabase = SqlitePersistence.layerMemory;
const layerTest = Layer.mergeAll(
  layerDatabase,
  ProjectionStore.layer.pipe(Layer.provide(NodeCrypto.layerDigest), Layer.provide(layerDatabase)),
  ProviderReplayHarness.layerWithRegistry(
    { name: "remote-delegated-task" },
    ProviderAdapterRegistry.layerFromAdapters([adapter]),
    {
      databaseLayer: layerDatabase,
      runEffectWorker: false,
      continuationRequests: Layer.effect(
        ProviderContinuationRequests.ProviderContinuationRequests,
        Offers.pipe(
          Effect.map((offers) => ({
            offer: (request: ProviderContinuationRequests.ProviderContinuationRequest) =>
              Ref.update(offers, (seen) => [...seen, request]),
            take: Effect.never,
          })),
        ),
      ).pipe(Layer.provide(layerOffers)),
    },
  ),
  // The same memoized offers the queue above records into.
  layerOffers,
);

const seedLiveThread = (name: string, delegatedFrom?: OrchestrationV2DelegatedFrom) =>
  Effect.gen(function* () {
    const orchestrator = yield* Orchestrator.OrchestratorV2;
    const sink = yield* EventSink.EventSinkV2;
    const now = yield* DateTime.now;
    const threadId = ThreadId.make(`thread:${name}`);
    const runId = RunId.make(`run:${name}`);
    const rootNodeId = NodeId.make(`node:${name}:root`);
    const providerThreadId = ProviderThreadId.make(`provider-thread:${name}`);
    yield* orchestrator.dispatch({
      type: "thread.create",
      createdBy: delegatedFrom ? "agent" : "user",
      creationSource: delegatedFrom ? "mcp" : "web",
      ...(delegatedFrom && { linkOrigin: { sessionId: "link", label: "Laptop" }, delegatedFrom }),
      commandId: CommandId.make(`command:create:${name}`),
      threadId,
      projectId: ProjectId.make("project:remote-delegated-task"),
      title: delegatedFrom ? "Worker" : "Parent",
      modelSelection,
      runtimeMode: "full-access",
      interactionMode: "default",
      branch: null,
      worktreePath: null,
    });
    yield* sink.write({
      commandId: CommandId.make(`command:seed:${name}`),
      events: [
        {
          id: EventId.make(`event:seed-provider-thread:${name}`),
          type: "provider-thread.updated",
          threadId,
          driver,
          providerInstanceId: instanceId,
          occurredAt: now,
          payload: {
            id: providerThreadId,
            driver,
            providerInstanceId: instanceId,
            providerSessionId: null,
            appThreadId: threadId,
            ownerNodeId: rootNodeId,
            nativeThreadRef: { driver, nativeId: `native:${name}`, strength: "strong" },
            nativeConversationHeadRef: null,
            status: "active",
            firstRunOrdinal: 1,
            lastRunOrdinal: 1,
            handoffIds: [],
            forkedFrom: null,
            createdAt: now,
            updatedAt: now,
          },
        },
        {
          id: EventId.make(`event:seed-node:${name}`),
          type: "node.updated",
          threadId,
          runId,
          nodeId: rootNodeId,
          driver,
          providerInstanceId: instanceId,
          occurredAt: now,
          payload: {
            id: rootNodeId,
            threadId,
            runId,
            parentNodeId: null,
            rootNodeId,
            kind: "root_turn",
            status: "running",
            countsForRun: true,
            providerThreadId,
            providerTurnId: null,
            nativeItemRef: null,
            runtimeRequestId: null,
            checkpointScopeId: null,
            startedAt: now,
            completedAt: null,
          },
        },
        {
          id: EventId.make(`event:seed-run:${name}`),
          type: "run.updated",
          threadId,
          runId,
          nodeId: rootNodeId,
          providerInstanceId: instanceId,
          occurredAt: now,
          payload: {
            id: runId,
            threadId,
            ordinal: 1,
            providerInstanceId: instanceId,
            modelSelection,
            providerThreadId,
            userMessageId: MessageId.make(`message:seed-user:${name}`),
            rootNodeId,
            activeAttemptId: null,
            status: "running",
            requestedAt: now,
            startedAt: now,
            completedAt: null,
            checkpointId: null,
            contextHandoffId: null,
          },
        },
      ],
    });
    return { threadId, runId, rootNodeId };
  });

const remoteChild = {
  environmentId: EnvironmentId.make("environment:box"),
  threadId: ThreadId.make("thread:on-the-box"),
  label: "Box",
};

it.layer(layerTest)("a delegated task in a linked environment", (it) => {
  it.effect("is recorded on its parent without a child thread here, once", () =>
    Effect.gen(function* () {
      const orchestrator = yield* Orchestrator.OrchestratorV2;
      const parent = yield* seedLiveThread("records");
      const request = {
        type: "delegated_task.remote.request" as const,
        commandId: CommandId.make("command:remote-delegate:records"),
        parentThreadId: parent.threadId,
        parentRunId: parent.runId,
        parentNodeId: parent.rootNodeId,
        task: "Run the suite there.",
        driver: ProviderDriverKind.make("remote"),
        modelSelection,
        remoteChild,
        completionWake: "always" as const,
      };
      yield* orchestrator.dispatch(request);
      yield* orchestrator.dispatch(request);
      const projection = yield* orchestrator.getThreadProjection(parent.threadId);
      assert.equal(projection.subagents.length, 1);
      const [task] = projection.subagents;
      assert.equal(task?.childThreadId, null);
      assert.deepEqual(task?.remoteChild, remoteChild);
      assert.deepEqual(task?.modelSelection, modelSelection);
      assert.equal(task?.status, "running");
      const item = projection.turnItems.find((candidate) => candidate.type === "subagent");
      assert.deepEqual(item?.type === "subagent" ? item.remoteChild : undefined, remoteChild);
      // No thread was created here for the child.
      assert.equal(yield* orchestrator.getThreadShell(remoteChild.threadId), null);
      const other = yield* seedLiveThread("records-no-task");
      const index = yield* (yield* ProjectionStore.ProjectionStoreV2).listActiveShellIndex();
      assert.isTrue(index.find((entry) => entry.id === parent.threadId)?.hasRemoteTasks);
      assert.isFalse(index.find((entry) => entry.id === other.threadId)?.hasRemoteTasks);
      // Nothing here can cancel the task there, so it must not block archiving.
      yield* orchestrator.dispatch({
        type: "thread.archive",
        commandId: CommandId.make("command:archive:records"),
        threadId: parent.threadId,
      });
      const archived = yield* orchestrator.getThreadProjection(parent.threadId);
      assert.isNotNull(archived.thread.archivedAt);
      assert.equal(archived.runs[0]?.delegatedCompletion?.disposition, "disposed");
      assert.equal(archived.subagents[0]?.completionDelivery?.state, "disposed");
    }),
  );

  it.effect("wakes its parent with the result when it completes there", () =>
    Effect.gen(function* () {
      const orchestrator = yield* Orchestrator.OrchestratorV2;
      const parent = yield* seedLiveThread("completes");
      const recorded = yield* orchestrator.dispatch({
        type: "delegated_task.remote.request",
        commandId: CommandId.make("command:remote-delegate:completes"),
        parentThreadId: parent.threadId,
        parentRunId: parent.runId,
        parentNodeId: parent.rootNodeId,
        task: "Run the suite there.",
        driver: ProviderDriverKind.make("remote"),
        modelSelection,
        remoteChild,
        completionWake: "always",
      });
      const taskEvent = recorded.storedEvents.find(
        (stored) => stored.event.type === "subagent.updated",
      );
      const taskId =
        taskEvent?.event.type === "subagent.updated" ? taskEvent.event.payload.id : undefined;
      assert.isDefined(taskId);
      // Until it completes, it is open, and a restarted follower picks it up.
      const projections = yield* ProjectionStore.ProjectionStoreV2;
      const openFor = projections.getOpenRemoteDelegatedTasks.pipe(
        Effect.map((open) => open.filter((task) => task.parentThreadId === parent.threadId)),
      );
      assert.deepEqual(yield* openFor, [{ parentThreadId: parent.threadId, taskId: taskId! }]);
      const offers = yield* Offers;
      yield* Ref.set(offers, []);
      const complete = (result: string) =>
        orchestrator.dispatch({
          type: "delegated_task.remote.complete",
          commandId: CommandId.make(`command:remote-complete:${result}`),
          parentThreadId: parent.threadId,
          taskId: taskId!,
          status: "completed",
          result,
          stoppedThere: "ran-out",
        });
      yield* complete("All 412 tests pass on the box.");
      // A second report is refused, so the first result stands.
      const late = yield* complete("A late, different answer.").pipe(Effect.flip);
      assert.equal(late._tag, "OrchestratorDispatchError");

      const projection = yield* orchestrator.getThreadProjection(parent.threadId);
      const task = projection.subagents.find((candidate) => candidate.id === taskId);
      assert.equal(task?.status, "completed");
      assert.equal(task?.result, "All 412 tests pass on the box.");
      // The live parent run claimed it, so task_status acknowledges it as for a local child.
      assert.equal(task?.completionDelivery?.state, "claimed");
      // Nothing is left for the follower to pick up after a restart.
      assert.deepEqual(yield* openFor, []);
      const item = projection.turnItems.find(
        (candidate) => candidate.type === "subagent" && candidate.subagentId === taskId,
      );
      assert.equal(item?.status, "completed");
      // The parent's live run is offered the delivery, as for a local child.
      const delivery = projection.runs.find((run) => run.id === parent.runId)?.delegatedCompletion
        ?.delivery;
      assert.deepEqual(delivery?.taskIds, [taskId]);
      const offered = yield* Ref.get(offers);
      assert.equal(offered.length, 1);
      assert.equal(offered[0]?.threadId, parent.threadId);

      // The task has finished, but the parent has not acknowledged its result yet.
      yield* orchestrator.dispatch({
        type: "thread.archive",
        commandId: CommandId.make("command:archive:completes"),
        threadId: parent.threadId,
      });
      const archived = yield* orchestrator.getThreadProjection(parent.threadId);
      assert.equal(archived.subagents[0]?.result, task?.result);
      assert.equal(archived.subagents[0]?.completionDelivery?.state, "disposed");
      assert.isNull(archived.runs[0]?.delegatedCompletion?.delivery);
    }),
  );
});

it.effect("keeps a remotely delegated worker open until its restart continuation settles", () =>
  Effect.gen(function* () {
    const orchestrator = yield* Orchestrator.OrchestratorV2;
    const outbox = yield* EffectOutbox.EffectOutboxV2;
    const sink = yield* EventSink.EventSinkV2;
    const { threadId, runId } = yield* seedLiveThread("restart", {
      environmentId: EnvironmentId.make("environment:laptop"),
      threadId: ThreadId.make("thread:parent"),
      title: "Parent",
    });
    const run = (yield* orchestrator.getThreadProjection(threadId)).runs[0]!;
    const continuationId = RunId.make("run:continuation");
    const effectId = `effect:restart-continuation:${continuationId}`;
    yield* outbox.enqueue([
      {
        id: effectId,
        commandId: CommandId.make("command:restart-prepare"),
        threadId,
        request: { type: "provider-runtime.continue", sourceRunId: continuationId },
      },
    ]);
    const now = yield* DateTime.now;
    yield* sink.write({
      events: [
        {
          id: EventId.make("event:shutdown"),
          type: "run.updated",
          threadId,
          runId,
          occurredAt: now,
          payload: { ...run, status: "cancelled", completedAt: now },
        },
        // A second restart cancelled the continuation before its provider started.
        {
          id: EventId.make("event:second-shutdown"),
          type: "run.updated",
          threadId,
          runId: continuationId,
          occurredAt: now,
          payload: {
            ...run,
            id: continuationId,
            ordinal: 2,
            userMessageId: MessageId.make("message:continuation"),
            rootNodeId: null,
            restartContinuationOfRunId: runId,
            status: "cancelled",
            startedAt: null,
            completedAt: now,
          },
        },
      ],
    });
    const autoSettle = (phase: string) =>
      orchestrator.dispatch({
        type: "thread.auto-settle",
        commandId: CommandId.make(`command:auto-settle:${phase}`),
        threadId,
        snapshotAt: now,
      });
    const workerId = "worker";
    for (const phase of ["pending", "running"]) {
      if (phase === "running") yield* outbox.claimNext({ workerId });
      const error = yield* autoSettle(phase).pipe(Effect.flip);
      assert.instanceOf(error, Orchestrator.OrchestratorDispatchError);
    }
    assert.isNull((yield* orchestrator.getThreadProjection(threadId)).thread.settledAt);

    assert.isTrue(yield* outbox.succeed({ effectId, workerId }));
    yield* autoSettle("done");
    assert.isNotNull((yield* orchestrator.getThreadProjection(threadId)).thread.settledAt);
  }).pipe(Effect.provide(layerTest)),
);

it.effect(
  "local delegated_task completion records actual executedModel from child turn and omits when unconfirmed",
  () =>
    Effect.gen(function* () {
      const orchestrator = yield* Orchestrator.OrchestratorV2;
      const sink = yield* EventSink.EventSinkV2;
      const parent = yield* seedLiveThread("local-executed-model");

      const runLocalDelegate = Effect.fnUntraced(function* (
        tag: string,
        reportedModel: string | undefined,
      ) {
        const requested = yield* orchestrator.dispatch({
          type: "delegated_task.request",
          createdBy: "agent",
          creationSource: "mcp",
          commandId: CommandId.make(`command:local-delegate:${tag}`),
          parentThreadId: parent.threadId,
          parentRunId: parent.runId,
          parentNodeId: parent.rootNodeId,
          task: `Run ${tag}`,
          modelSelection,
          runtimeMode: "full-access",
          interactionMode: "default",
          completionWake: "always",
        });
        const taskEvent = requested.storedEvents.find(
          (stored) => stored.event.type === "subagent.updated",
        );
        const taskId =
          taskEvent?.event.type === "subagent.updated" ? taskEvent.event.payload.id : undefined;
        assert.isDefined(taskId);

        const parentProjection = yield* orchestrator.getThreadProjection(parent.threadId);
        const childThreadId = parentProjection.subagents.find(
          (candidate) => candidate.id === taskId,
        )?.childThreadId;
        assert.isNotNull(childThreadId ?? null);

        const child = yield* orchestrator.getThreadProjection(childThreadId!);
        const childRun = child.runs[0]!;
        const attempt = child.attempts.find((row) => row.id === childRun.activeAttemptId)!;
        const rootNode = child.nodes.find((row) => row.id === childRun.rootNodeId)!;
        const now = yield* DateTime.now;
        yield* sink.write({
          events: [
            {
              id: EventId.make(`event:local-delegate:${tag}:turn`),
              type: "provider-turn.updated",
              threadId: childThreadId!,
              runId: childRun.id,
              occurredAt: now,
              payload: {
                id: ProviderTurnId.make(`turn:local-delegate:${tag}`),
                providerThreadId: attempt.providerThreadId,
                nodeId: rootNode.id,
                runAttemptId: childRun.activeAttemptId,
                nativeTurnRef: null,
                ordinal: 1,
                status: "completed",
                startedAt: now,
                completedAt: now,
                ...(reportedModel === undefined ? {} : { model: reportedModel }),
              },
            },
            {
              id: EventId.make(`event:local-delegate:${tag}:reply`),
              type: "message.updated",
              threadId: childThreadId!,
              runId: childRun.id,
              nodeId: rootNode.id,
              occurredAt: now,
              payload: {
                id: MessageId.make(`message:local-delegate:${tag}:reply`),
                threadId: childThreadId!,
                runId: childRun.id,
                nodeId: rootNode.id,
                role: "assistant",
                text: `Completed ${tag}`,
                attachments: [],
                streaming: false,
                createdBy: "agent",
                creationSource: "provider",
                createdAt: now,
                updatedAt: now,
              },
            },
            {
              id: EventId.make(`event:local-delegate:${tag}:attempt`),
              type: "run-attempt.updated",
              threadId: childThreadId!,
              runId: childRun.id,
              nodeId: rootNode.id,
              occurredAt: now,
              payload: { ...attempt, status: "completed", startedAt: now, completedAt: now },
            },
            {
              id: EventId.make(`event:local-delegate:${tag}:node`),
              type: "node.updated",
              threadId: childThreadId!,
              runId: childRun.id,
              nodeId: rootNode.id,
              occurredAt: now,
              payload: { ...rootNode, status: "completed", startedAt: now, completedAt: now },
            },
            {
              id: EventId.make(`event:local-delegate:${tag}:run`),
              type: "run.updated",
              threadId: childThreadId!,
              runId: childRun.id,
              nodeId: rootNode.id,
              occurredAt: now,
              payload: { ...childRun, status: "completed", startedAt: now, completedAt: now },
            },
          ],
        });
        yield* orchestrator.recoverDelegatedTasks;
        const settledParent = yield* orchestrator.getThreadProjection(parent.threadId);
        const childShell = yield* (yield* ProjectionStore.ProjectionStoreV2).getThreadShell(
          childThreadId!,
        );
        return {
          task: settledParent.subagents.find((candidate) => candidate.id === taskId)!,
          childShell,
        };
      });

      const confirmed = yield* runLocalDelegate("confirmed", "gpt-5.4-mini");
      assert.equal(confirmed.task.status, "completed");
      assert.equal(confirmed.task.model, "gpt-5.4");
      assert.equal(confirmed.task.executedModel, "gpt-5.4-mini");
      assert.equal(confirmed.childShell?.latestExecutedModel, "gpt-5.4-mini");

      const unconfirmed = yield* runLocalDelegate("unconfirmed", undefined);
      assert.equal(unconfirmed.task.status, "completed");
      assert.equal(unconfirmed.task.model, "gpt-5.4");
      assert.isUndefined(unconfirmed.task.executedModel);
      assert.isNull(unconfirmed.childShell?.latestExecutedModel);

      // Status-sync when a follow-up run starts running clears any stale executedModel on the task.
      const followupTaskId = NodeId.make("node:local-delegate:followup");
      const followupRunId = RunId.make("run:local-delegate:followup");
      const childThreadId = confirmed.task.childThreadId!;
      const childRun = (yield* orchestrator.getThreadProjection(childThreadId)).runs[0]!;
      const now = yield* DateTime.now;
      yield* sink.write({
        events: [
          {
            id: EventId.make("event:local-delegate:followup:stale-task"),
            type: "subagent.updated",
            threadId: parent.threadId,
            runId: parent.runId,
            nodeId: followupTaskId,
            occurredAt: now,
            payload: {
              ...confirmed.task,
              id: followupTaskId,
              status: "pending",
              result: null,
              executedModel: "gpt-5.4-mini",
              completedAt: null,
              updatedAt: now,
            },
          },
        ],
      });
      const synced = yield* orchestrator.streamDomainEvents.pipe(
        Stream.filter(
          (event) =>
            event.type === "subagent.updated" &&
            event.threadId === parent.threadId &&
            event.payload.id === followupTaskId &&
            event.payload.status === "running",
        ),
        Stream.take(1),
        Stream.runHead,
        Effect.forkScoped({ startImmediately: true }),
      );
      yield* sink.write({
        events: [
          {
            id: EventId.make("event:local-delegate:followup:run-starting"),
            type: "run.updated",
            threadId: childThreadId,
            runId: followupRunId,
            occurredAt: now,
            payload: {
              ...childRun,
              id: followupRunId,
              ordinal: 2,
              delegatedTaskId: followupTaskId,
              status: "starting",
              startedAt: null,
              completedAt: null,
            },
          },
        ],
      });
      yield* Fiber.join(synced);
      const restartedParent = yield* orchestrator.getThreadProjection(parent.threadId);
      const restartedTask = restartedParent.subagents.find(
        (candidate) => candidate.id === followupTaskId,
      );
      assert.equal(restartedTask?.status, "running");
      assert.isUndefined(restartedTask?.executedModel);
    }).pipe(Effect.scoped, Effect.provide(layerTest)),
);

it.effect(
  "remote delegated_task completion preserves actual executedModel and clears stale value when unconfirmed",
  () =>
    Effect.gen(function* () {
      const orchestrator = yield* Orchestrator.OrchestratorV2;
      const sink = yield* EventSink.EventSinkV2;
      const parent = yield* seedLiveThread("remote-executed-model");

      const requestRemote = Effect.fnUntraced(function* (tag: string) {
        const recorded = yield* orchestrator.dispatch({
          type: "delegated_task.remote.request",
          commandId: CommandId.make(`command:remote-model:${tag}`),
          parentThreadId: parent.threadId,
          parentRunId: parent.runId,
          parentNodeId: parent.rootNodeId,
          task: `Run remote ${tag}`,
          driver: ProviderDriverKind.make("remote"),
          modelSelection,
          remoteChild: {
            ...remoteChild,
            threadId: ThreadId.make(`thread:remote-model:${tag}`),
          },
          completionWake: "always",
        });
        const taskEvent = recorded.storedEvents.find(
          (stored) => stored.event.type === "subagent.updated",
        );
        const taskId =
          taskEvent?.event.type === "subagent.updated" ? taskEvent.event.payload.id : undefined;
        assert.isDefined(taskId);
        return taskId!;
      });

      const confirmedId = yield* requestRemote("confirmed");
      yield* orchestrator.dispatch({
        type: "delegated_task.remote.complete",
        commandId: CommandId.make("command:remote-model:complete:confirmed"),
        parentThreadId: parent.threadId,
        taskId: confirmedId,
        status: "completed",
        result: "Done on remote",
        executedModel: "claude-sonnet-4-6",
        stoppedThere: "ran-out",
      });
      const confirmedParent = yield* orchestrator.getThreadProjection(parent.threadId);
      const confirmedTask = confirmedParent.subagents.find(
        (candidate) => candidate.id === confirmedId,
      );
      assert.equal(confirmedTask?.status, "completed");
      assert.equal(confirmedTask?.model, "gpt-5.4");
      assert.equal(confirmedTask?.executedModel, "claude-sonnet-4-6");

      const unconfirmedId = yield* requestRemote("unconfirmed");
      const openParent = yield* orchestrator.getThreadProjection(parent.threadId);
      const openTask = openParent.subagents.find((candidate) => candidate.id === unconfirmedId)!;
      const now = yield* DateTime.now;
      yield* sink.write({
        events: [
          {
            id: EventId.make("event:remote-model:stale-seed"),
            type: "subagent.updated",
            threadId: parent.threadId,
            runId: parent.runId,
            nodeId: unconfirmedId,
            occurredAt: now,
            payload: { ...openTask, executedModel: "claude-opus-4-6", updatedAt: now },
          },
        ],
      });
      yield* orchestrator.dispatch({
        type: "delegated_task.remote.complete",
        commandId: CommandId.make("command:remote-model:complete:unconfirmed"),
        parentThreadId: parent.threadId,
        taskId: unconfirmedId,
        status: "completed",
        result: "Done without reported model",
        stoppedThere: "ran-out",
      });
      const unconfirmedParent = yield* orchestrator.getThreadProjection(parent.threadId);
      const unconfirmedTask = unconfirmedParent.subagents.find(
        (candidate) => candidate.id === unconfirmedId,
      );
      assert.equal(unconfirmedTask?.status, "completed");
      assert.equal(unconfirmedTask?.model, "gpt-5.4");
      assert.isUndefined(unconfirmedTask?.executedModel);
    }).pipe(Effect.provide(layerTest)),
);
