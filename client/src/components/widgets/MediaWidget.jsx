import { StarRating } from "../StarRating";
import { MediaCover } from "../MediaCover";
import { EmptyState } from "../EmptyState";
import { relativeDay } from "../../utils/dates";

export function MediaWidget({ data }) {
  return (
    <>
      {data.recent.length === 0 ? (
        <EmptyState icon="🎞️" text="Log a book, movie or game you started or finished." to="/media" linkText="Add media" />
      ) : (
        <ul className="widget-list fill-list">
          {data.recent.map((item) => (
            <li key={item.id}>
              <MediaCover url={item.cover_url} type={item.type} size="sm" />
              <span className="grow">
                <strong>{item.title}</strong>
                <small className="muted">
                  {item.status === "finished" ? `Finished ${relativeDay(item.completion_date || item.created_at)}` : "In progress"}
                </small>
              </span>
              {item.rating && <StarRating value={item.rating} size="sm" />}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
