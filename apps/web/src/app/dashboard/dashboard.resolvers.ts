import { inject } from "@angular/core";
import type { ActivatedRouteSnapshot, ResolveFn } from "@angular/router";
import { type NamedOption, toOptions } from "@app/dashboard/forms/named-option";
import { EventService } from "@app/dashboard/services/event.service";
import { RefService } from "@app/dashboard/services/ref.service";
import { ResearchLinesService } from "@app/dashboard/services/research-lines.service";
import { MemberService } from "@app/shared/services/member.service";
import { NewsService } from "@app/shared/services/news.service";
import { ProjectService } from "@app/shared/services/project.service";
import { PublicationService } from "@app/shared/services/publication.service";
import type { AdminEvent, AdminUniversity, Journal } from "@gmcan/contracts/admin";
import type { AdminMemberListItem } from "@gmcan/contracts/admin";
import type { AdminMember, AdminNews, AdminProject, AdminPublication, AuthorCandidate } from "@gmcan/contracts/admin";
import type { PublicEvent } from "@gmcan/contracts/public";
import { type Observable, map, of } from "rxjs";

/** Returns null on the add route, which has no `:id`. */
export function byId<T>(route: ActivatedRouteSnapshot, load: (id: number) => Observable<T>): Observable<T | null> {
  const id = route.paramMap.get("id");
  return id === null ? of(null) : load(Number(id));
}

export const memberResolver: ResolveFn<AdminMember> = (route) =>
  inject(MemberService).getAdminMember(Number(route.paramMap.get("id")));

export const ownProfileResolver: ResolveFn<AdminMember> = () => inject(MemberService).getOwnProfile();

export const adminMembersResolver: ResolveFn<AdminMemberListItem[]> = () => inject(MemberService).listAdminMembers();

export const authorCandidatesResolver: ResolveFn<AuthorCandidate[]> = () => inject(MemberService).searchAuthors("");

export const adminEventsResolver: ResolveFn<PublicEvent[]> = () => inject(EventService).listAdmin();

export const adminResearchLinesResolver: ResolveFn<NamedOption[]> = () =>
  inject(ResearchLinesService).listAdmin().pipe(map(toOptions));

export const journalItemResolver: ResolveFn<Journal | null> = (route) => {
  const refs = inject(RefService);
  return byId(route, (id) => refs.getJournal(id));
};

export const universityItemResolver: ResolveFn<AdminUniversity | null> = (route) => {
  const refs = inject(RefService);
  return byId(route, (id) => refs.getUniversity(id));
};

export const eventItemResolver: ResolveFn<AdminEvent | null> = (route) => {
  const events = inject(EventService);
  return byId(route, (id) => events.get(id));
};

export const projectItemResolver: ResolveFn<AdminProject | null> = (route) => {
  const projects = inject(ProjectService);
  return byId(route, (id) => projects.getAdminProject(id));
};

export const publicationItemResolver: ResolveFn<AdminPublication | null> = (route) => {
  const publications = inject(PublicationService);
  return byId(route, (id) => publications.getAdminPublication(id));
};

export const newsItemResolver: ResolveFn<AdminNews | null> = (route) => {
  const news = inject(NewsService);
  return byId(route, (id) => news.getAdminNews(id));
};
