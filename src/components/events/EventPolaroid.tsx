import * as Dialog from "@radix-ui/react-dialog";
import ShimmerImage from "../shared/ShimmerImage";
import EventPost from "./EventPost";
import { eventImageUrl, formatEventDate, type LumaEvent } from "./events";

const TILTS = [-1.5, 1, -0.5, 1.5, -1];

type EventPolaroidProps = {
  event: LumaEvent;
  /** Photos from the day, shown right after the cover */
  photos?: string[];
  index: number;
};

export default function EventPolaroid({ event, photos = [], index }: EventPolaroidProps) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        className="block w-full cursor-pointer rounded-sm border border-zinc-100 bg-white p-2 pb-4 text-left shadow-media transition-transform duration-200 ease-out hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 md:p-3 md:pb-5"
        style={{ rotate: `${TILTS[index % TILTS.length]}deg` }}
      >
        <ShimmerImage
          src={eventImageUrl(event.cover, 600)}
          alt=""
          className="h-full w-full object-cover"
          rounded="rounded-sm"
          wrapperClassName="aspect-square w-full overflow-hidden"
        />
        <span className="mt-3 block truncate text-sm font-medium text-zinc-600 md:text-base">
          {event.title}
        </span>
        <span className="block text-sm text-zinc-400">{formatEventDate(event.date)}</span>
      </Dialog.Trigger>
      <EventPost event={event} images={[event.cover, ...photos, ...event.photos]} />
    </Dialog.Root>
  );
}
