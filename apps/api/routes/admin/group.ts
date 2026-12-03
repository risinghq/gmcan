import { AdminEquipmentApi, AdminGroupApi, AdminSoftwareApi } from "@gmcan/contracts/api";

import { routes } from "../../http/bind.js";
import { OK } from "../../http/respond.js";
import { found, notFound } from "../../lib/errors/app-error.js";
import {
  createEquipment,
  createSoftware,
  deleteEquipment,
  deleteSoftware,
  updateAbout,
  updateEquipment,
  updateGroup,
  updateSoftware,
} from "../../services/group/commands.js";
import {
  getEquipment,
  getSoftware,
  listAdminAbout,
  listAdminGroups,
  listEquipment,
  listSoftware,
  toAdminSoftwareViews,
} from "../../services/group/queries.js";

export const AdminGroupRoutes = routes(AdminGroupApi, {
  list: async () => listAdminGroups(),
  update: async (_c, { params, body }) => {
    if (!(await updateGroup(params.id, body))) throw notFound();
    return OK;
  },
  about: async (_c, { params }) => listAdminAbout(params.id),
  updateAbout: async (c, { params, body, file }) => {
    if (!(await updateAbout(params.id, body, file && { file, actorId: c.get("memberId") }))) throw notFound();
    return OK;
  },
  software: async (_c, { params }) => toAdminSoftwareViews(await listSoftware(params.groupId)),
  equipment: async (_c, { params }) => listEquipment(params.groupId),
});

export const AdminSoftwareRoutes = routes(AdminSoftwareApi, {
  get: async (_c, { params }) => found((await toAdminSoftwareViews([found(await getSoftware(params.id))]))[0]),
  create: async (_c, { body }) => ({ id: await createSoftware(body) }),
  update: async (_c, { params, body }) => {
    await updateSoftware(params.id, body);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteSoftware(params.id);
    return OK;
  },
});

export const AdminEquipmentRoutes = routes(AdminEquipmentApi, {
  get: async (_c, { params }) => found(await getEquipment(params.id)),
  create: async (_c, { body }) => ({ id: await createEquipment(body) }),
  update: async (_c, { params, body }) => {
    await updateEquipment(params.id, body);
    return OK;
  },
  remove: async (_c, { params }) => {
    await deleteEquipment(params.id);
    return OK;
  },
});
