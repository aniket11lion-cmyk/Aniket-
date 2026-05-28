/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Task {
  id: string;
  name: string;
  scheduledTime: string; // 24-hour time "HH:MM"
  alarmActive: boolean;
}
