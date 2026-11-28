import caretDown from "@tabler/icons/filled/caret-down.svg";
import caretRight from "@tabler/icons/filled/caret-right.svg";
import mailFilled from "@tabler/icons/filled/mail.svg";
import mapPinFilled from "@tabler/icons/filled/map-pin.svg";
import phoneFilled from "@tabler/icons/filled/phone.svg";
import arrowLeft from "@tabler/icons/outline/arrow-left.svg";
import arrowRight from "@tabler/icons/outline/arrow-right.svg";
import arrowUp from "@tabler/icons/outline/arrow-up.svg";
import article from "@tabler/icons/outline/article.svg";
import book from "@tabler/icons/outline/book.svg";
import brandFacebook from "@tabler/icons/outline/brand-facebook.svg";
import brandLinkedin from "@tabler/icons/outline/brand-linkedin.svg";
import brandWhatsapp from "@tabler/icons/outline/brand-whatsapp.svg";
import brandX from "@tabler/icons/outline/brand-x.svg";
import briefcase from "@tabler/icons/outline/briefcase.svg";
import bulb from "@tabler/icons/outline/bulb.svg";
import calendarEvent from "@tabler/icons/outline/calendar-event.svg";
import chartBar from "@tabler/icons/outline/chart-bar.svg";
import chevronDown from "@tabler/icons/outline/chevron-down.svg";
import chevronLeft from "@tabler/icons/outline/chevron-left.svg";
import chevronRight from "@tabler/icons/outline/chevron-right.svg";
import circleCheck from "@tabler/icons/outline/circle-check.svg";
import clockEdit from "@tabler/icons/outline/clock-edit.svg";
import externalLink from "@tabler/icons/outline/external-link.svg";
import fileDescription from "@tabler/icons/outline/file-description.svg";
import fileTypePdf from "@tabler/icons/outline/file-type-pdf.svg";
import history from "@tabler/icons/outline/history.svg";
import layoutDashboard from "@tabler/icons/outline/layout-dashboard.svg";
import menu from "@tabler/icons/outline/menu-2.svg";
import news from "@tabler/icons/outline/news.svg";
import photoUp from "@tabler/icons/outline/photo-up.svg";
import plus from "@tabler/icons/outline/plus.svg";
import school from "@tabler/icons/outline/school.svg";
import search from "@tabler/icons/outline/search.svg";
import user from "@tabler/icons/outline/user.svg";
import users from "@tabler/icons/outline/users.svg";
import x from "@tabler/icons/outline/x.svg";

export const ICONS = {
  "arrow-left": arrowLeft,
  "arrow-right": arrowRight,
  "arrow-up": arrowUp,
  article,
  book,
  "brand-facebook": brandFacebook,
  "brand-linkedin": brandLinkedin,
  "brand-whatsapp": brandWhatsapp,
  "brand-x": brandX,
  briefcase,
  bulb,
  "calendar-event": calendarEvent,
  "caret-down": caretDown,
  "caret-right": caretRight,
  "chart-bar": chartBar,
  "chevron-down": chevronDown,
  "chevron-left": chevronLeft,
  "chevron-right": chevronRight,
  "circle-check": circleCheck,
  "clock-edit": clockEdit,
  "external-link": externalLink,
  "file-description": fileDescription,
  "file-type-pdf": fileTypePdf,
  history,
  "layout-dashboard": layoutDashboard,
  mail: mailFilled,
  "map-pin": mapPinFilled,
  menu,
  news,
  phone: phoneFilled,
  "photo-up": photoUp,
  plus,
  school,
  search,
  user,
  users,
  x,
};

export type IconName = keyof typeof ICONS;
