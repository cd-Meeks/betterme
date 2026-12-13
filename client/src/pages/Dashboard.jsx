import { useEffect, useRef, useState } from "react";
import { useRequireUser } from "../hooks/useRequireUser";
import { useFetch } from "../hooks/useFetch";
import { PageStatus } from "../components/PageStatus";
import { WidgetCard } from "../components/WidgetCard";
import { AddWidgetMenu } from "../components/AddWidgetMenu";
import { WelcomeBanner } from "../components/WelcomeBanner";
import { WIDGETS } from "../components/widgets";
import { api } from "../utils/api";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function moveItem(list, fromKey, toKey) {
  const from = list.findIndex((w) => w.key === fromKey);
  const to = list.findIndex((w) => w.key === toKey);
  if (from === -1 || to === -1 || from === to) return list;
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

export default function Dashboard() {
  const user = useRequireUser();
  const { data, error, loading, reload } = useFetch(user && "/api/dashboard");
  const [order, setOrder] = useState([]);
  const [armed, setArmed] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [saveError, setSaveError] = useState("");
  const orderBeforeDrag = useRef(null);

  useEffect(() => {
    if (data) setOrder(data.widgets);
  }, [data]);

  useEffect(() => {
    function disarm() {
      setArmed(null);
    }
    window.addEventListener("mouseup", disarm);
    window.addEventListener("touchend", disarm);
    return () => {
      window.removeEventListener("mouseup", disarm);
      window.removeEventListener("touchend", disarm);
    };
  }, []);

  async function saveOrder(list) {
    try {
      await api("/api/widgets/order", { method: "PUT", body: { ids: list.map((w) => w.id) } });
      setSaveError("");
    } catch (err) {
      setSaveError(err.message);
      setOrder(orderBeforeDrag.current);
    }
  }

  async function remove(widget) {
    setOrder((list) => list.filter((w) => w.key !== widget.key));
    try {
      await api(`/api/widgets/${widget.id}`, { method: "PUT", body: { enabled: false } });
      reload();
    } catch (err) {
      setSaveError(err.message);
      reload();
    }
  }

  function dragHandlers(widget) {
    return {
      draggable: armed === widget.key,
      onDragStart: (e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", widget.key);
        orderBeforeDrag.current = order;
        setDragging(widget.key);
      },
      onDragOver: (e) => {
        if (!dragging) return;
        e.preventDefault();
        if (dragging !== widget.key) {
          setOrder((list) => moveItem(list, dragging, widget.key));
        }
      },
      onDrop: (e) => e.preventDefault(),
      onDragEnd: () => {
        const before = orderBeforeDrag.current.map((w) => w.key).join();
        const after = order.map((w) => w.key).join();
        setDragging(null);
        setArmed(null);
        if (before !== after) saveOrder(order);
      },
    };
  }

  if (!user) return null;

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1>{greeting()}, {user.username}</h1>
          <p className="muted">Here's how you're doing across the board. Drag a widget by its ⠿ handle to move it.</p>
        </div>
      </div>
      <PageStatus loading={loading && !data} error={error} />
      {saveError && <p className="error-message">{saveError}</p>}
      {data?.new_user && <WelcomeBanner username={user.username} />}
      {data && order.length === 0 && (
        <div className="empty-state">
          <p>Your dashboard is empty. Add a widget to get started.</p>
        </div>
      )}
      {data && (
        <div className="widget-grid">
          {order.map((widget) => {
            const meta = WIDGETS[widget.key];
            if (!meta || !data.data[widget.key]) return null;
            const Widget = meta.component;
            return (
              <WidgetCard
                key={widget.key}
                widgetKey={widget.key}
                title={widget.name}
                icon={meta.icon}
                to={meta.to}
                fit={meta.fit}
                dragging={dragging === widget.key}
                onArm={() => setArmed(widget.key)}
                dragHandlers={dragHandlers(widget)}
                onRemove={() => remove(widget)}
              >
                <Widget data={data.data[widget.key]} onChange={reload} />
              </WidgetCard>
            );
          })}
        </div>
      )}
      {data && <AddWidgetMenu onAdded={reload} />}
    </div>
  );
}
