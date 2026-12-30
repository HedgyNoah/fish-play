import { BigButton } from "../ui.tsx";

/** One message and one way out, for the rare dead ends. */
export function PairNotice({
  title,
  note,
  action,
  onAction,
}: {
  title: string;
  note: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="fp-fade fp-screen mx-auto flex w-full max-w-md flex-col px-4 pb-safe">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <h2 className="text-[28px] leading-tight text-ink">{title}</h2>
        <p className="mt-3 max-w-[300px] text-[15px] leading-relaxed text-muted">{note}</p>
      </div>
      <BigButton onClick={onAction}>{action}</BigButton>
    </div>
  );
}

/** The other phone loaded an older or newer set of cards. */
export function OutdatedNotice() {
  return (
    <PairNotice
      title="Hai máy đang khác phiên bản"
      note="Tải lại trang trên cả hai máy là chơi tiếp được. Phòng vẫn được giữ."
      action="Tải lại trang"
      onAction={() => window.location.reload()}
    />
  );
}
