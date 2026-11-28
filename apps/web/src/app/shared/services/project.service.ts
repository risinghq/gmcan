import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import type { AdminProject, ProjectWrite } from "@gmcan/contracts/admin";
import type { AdminProjectListItem } from "@gmcan/contracts/admin";
import type { Created, OkStatus, PublicProject } from "@gmcan/contracts/public";
import { Observable } from "rxjs";

import { GLOBAL } from "./global";

@Injectable({ providedIn: "root" })
export class ProjectService {
  private http = inject(HttpClient);

  listProjects(): Observable<PublicProject[]> {
    return this.http.get<PublicProject[]>(GLOBAL.api("projects"));
  }

  listAdminProjects(): Observable<AdminProjectListItem[]> {
    return this.http.get<AdminProjectListItem[]>(GLOBAL.admin("projects"));
  }

  getAdminProject(id: number): Observable<AdminProject> {
    return this.http.get<AdminProject>(GLOBAL.admin(`projects/${id}`));
  }

  createProject(body: ProjectWrite): Observable<Created> {
    return this.http.post<Created>(GLOBAL.admin("projects"), body);
  }

  updateProject(id: number, body: ProjectWrite): Observable<OkStatus> {
    return this.http.put<OkStatus>(GLOBAL.admin(`projects/${id}`), body);
  }

  deleteProject(id: number): Observable<OkStatus> {
    return this.http.delete<OkStatus>(GLOBAL.admin(`projects/${id}`));
  }
}
