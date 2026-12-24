import "@culmen/css/avatar.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import { channelIcon, notificationIcon, bookmarkIcon, searchIcon } from "@culmen/icons";
import { Avatar } from "@culmen/react/avatar";
import { Icon } from "@culmen/react/icon";
import { IconButton } from "@culmen/react/icon-button";
import { Sidebar } from "@culmen/react/sidebar";
import type { ReactNode } from "react";
import type { Place } from "../chat/chat.ts";
import { useChatState, useLinkTo, usePerson, useWhere } from "../chat/use-chat.ts";

function PlaceLink(props: { to: string; icon: ReactNode; count: number; children: ReactNode }) {
  const [{ place }] = useWhere();
  const linkTo = useLinkTo();
  return (
    <Sidebar.MenuItem>
      <Sidebar.MenuLink
        {...linkTo({ place: props.to })}
        icon={props.icon}
        current={place === props.to}
        unread={props.count > 0}
        badge={props.count > 0 && props.count}
      >
        {props.children}
      </Sidebar.MenuLink>
    </Sidebar.MenuItem>
  );
}

function ChannelLink({ place }: { place: Place }) {
  const count = useChatState(({ unread }) => unread[place.id]?.count ?? 0);
  return (
    <PlaceLink to={place.id} icon={<Icon icon={channelIcon} decorative />} count={count}>
      {place.name}
    </PlaceLink>
  );
}

function PersonLink({ place }: { place: Place }) {
  const { name, presence } = usePerson(place.people[0]!);
  const count = useChatState(({ unread }) => unread[place.id]?.count ?? 0);
  return (
    <PlaceLink
      to={place.id}
      icon={<Avatar name={name} presence={presence} size="sm" />}
      count={count}
    >
      {name}
    </PlaceLink>
  );
}

export function Places({ onSearch }: { onSearch: () => void }) {
  const places = useChatState((state) => state.places);
  const news = useChatState(({ activity }) => activity.filter(({ unread }) => unread).length);
  return (
    <Sidebar.Root aria-label="Conversations">
      <Sidebar.Header>
        <div className="team">
          <strong>Acme Inc</strong>
          <IconButton icon={searchIcon} aria-label="Search" onClick={onSearch} />
        </div>
      </Sidebar.Header>
      <Sidebar.Content>
        <Sidebar.Group>
          <Sidebar.Menu>
            <PlaceLink
              to="activity"
              icon={<Icon icon={notificationIcon} decorative />}
              count={news}
            >
              Activity
            </PlaceLink>
            <PlaceLink to="saved" icon={<Icon icon={bookmarkIcon} decorative />} count={0}>
              Saved
            </PlaceLink>
          </Sidebar.Menu>
        </Sidebar.Group>
        <Sidebar.Group label="Channels" collapsible>
          <Sidebar.Menu>
            {places.map(
              (place) => place.kind === "channel" && <ChannelLink key={place.id} place={place} />,
            )}
          </Sidebar.Menu>
        </Sidebar.Group>
        <Sidebar.Group label="People and agents" collapsible>
          <Sidebar.Menu>
            {places.map(
              (place) => place.kind === "person" && <PersonLink key={place.id} place={place} />,
            )}
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
    </Sidebar.Root>
  );
}
