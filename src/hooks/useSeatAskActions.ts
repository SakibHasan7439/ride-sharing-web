"use client";

import { useConfirm } from "@/components/ui/dialog";
import { useAction } from "@/hooks/useAction";
import { useSession } from "@/providers/SessionProvider";
import type { SeatRequest } from "@/types/ride";

/** Driver and passenger actions on package seat asks, with confirmations and toasts. */
export function useSeatAskActions() {
  const {
    acceptSeatAsk,
    rejectSeatAsk,
    confirmSeatAsk,
    cancelSeatAsk,
    askToJoin,
  } = useSession();
  const confirm = useConfirm();
  const { busy, run } = useAction();

  return {
    busy,
    accept: (ask: SeatRequest) =>
      run(`accept:${ask.id}`, () => acceptSeatAsk(ask.id), {
        success: `Seat reserved for ${ask.passengerName}`,
        successDetail: "They’ll confirm to open the chat.",
        error: "Could not accept",
      }),
    decline: async (ask: SeatRequest) => {
      if (
        await confirm({
          title: `Decline ${ask.passengerName}?`,
          description: "They’ll be able to ask to join another package.",
          confirmLabel: "Decline",
          tone: "danger",
        })
      ) {
        await run(`decline:${ask.id}`, () => rejectSeatAsk(ask.id), {
          success: "Ask declined",
        });
      }
    },
    withdraw: async (ask: SeatRequest) => {
      if (
        await confirm({
          title: "Withdraw your acceptance?",
          description: `${ask.passengerName} hasn’t confirmed yet. Withdrawing cancels the ask and frees the reserved seat.`,
          confirmLabel: "Withdraw",
          tone: "danger",
        })
      ) {
        await run(`withdraw:${ask.id}`, () => cancelSeatAsk(ask.id), {
          success: "Acceptance withdrawn",
          successDetail: "The seat is available again.",
        });
      }
    },
    confirmSeat: (ask: SeatRequest) =>
      run(`confirm:${ask.id}`, () => confirmSeatAsk(ask.id), {
        success: "Seat confirmed",
        successDetail: `Chat with ${ask.riderName} is now open.`,
        error: "Could not confirm",
      }),
    cancelAsk: async (ask: SeatRequest) => {
      if (
        await confirm({
          title: "Cancel this package ask?",
          description:
            ask.status === "confirmed"
              ? "Your seat is confirmed. Cancelling releases it for other passengers; let the driver know in chat."
              : "You can ask to join this or another package later.",
          confirmLabel: "Cancel ask",
          cancelLabel: "Keep it",
          tone: "danger",
        })
      ) {
        await run(`cancel:${ask.id}`, () => cancelSeatAsk(ask.id), {
          success: "Ask cancelled",
        });
      }
    },
    join: (packageId: string, riderName: string) =>
      run(`join:${packageId}`, () => askToJoin(packageId), {
        success: "Ask sent",
        successDetail: `${riderName} will review your request.`,
        error: "Could not send your ask",
      }),
  };
}
