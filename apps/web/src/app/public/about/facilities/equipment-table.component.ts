import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";
import type { PublicEquipment } from "@gmcan/contracts/public";

@Component({
  selector: "app-equipment-table",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let text = language().facilitiesText;
    <h2 id="equipment-title">{{ text.equipment }}</h2>
    <p class="count">{{ equipment().length }} {{ text.machineCount }}</p>
    <div class="frame" role="region" aria-labelledby="equipment-title" tabindex="0">
      <table>
        <thead>
          <tr>
            <th scope="col">{{ text.machine }}</th>
            <th scope="col">{{ text.cpu }}</th>
            <th scope="col">{{ text.ram }}</th>
            <th scope="col">{{ text.gpu }}</th>
            <th scope="col">{{ text.storage }}</th>
          </tr>
        </thead>
        <tbody>
          @for (machine of equipment(); track machine.id) {
            <tr>
              <th scope="row">{{ machine.name }}</th>
              <td>{{ machine.cpu }}</td>
              <td>{{ machine.ram }}</td>
              <td>{{ machine.gpu ?? "—" }}</td>
              <td>{{ machine.storage }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    h2 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
      line-height: 1.3;
      color: var(--ink);
    }

    .count {
      margin: 8px 0 0;
      font-size: 15px;
      color: var(--text-2);
    }

    .frame {
      margin-top: 20px;
      overflow-x: auto;
      border: 1px solid var(--rule);
      border-radius: var(--radius);

      &:focus-visible {
        outline: 2px solid var(--green);
        outline-offset: 2px;
      }
    }

    table {
      width: 100%;
      min-width: 760px;
      border-collapse: collapse;
      font-size: 14px;
      line-height: 1.45;
      font-variant-numeric: tabular-nums;
    }

    th,
    td {
      padding: 12px 16px;
      text-align: left;
      vertical-align: top;
      border-bottom: 1px solid var(--rule);
    }

    tbody tr:last-child > * {
      border-bottom: 0;
    }

    thead th {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-2);
      white-space: nowrap;
      background: var(--band);
    }

    tbody th {
      font-weight: 600;
      color: var(--ink);
    }

    td {
      color: var(--text-2);
    }
  `,
})
export class EquipmentTableComponent {
  protected readonly language = inject(SessionService).language;

  readonly equipment = input.required<PublicEquipment[]>();
}
