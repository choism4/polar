'use client'

import { schemas } from '@polar-sh/client'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@polar-sh/orbit'
import { Box } from '@polar-sh/orbit/Box'

type ProrationBehaviorSetting = schemas['Organization']['proration_behavior']

export const PRORATION_BEHAVIOR_LABELS: Record<
  ProrationBehaviorSetting,
  string
> = {
  invoice: 'Prorate & charge now',
  prorate: 'Prorate on next invoice',
  next_period: 'Schedule for next cycle',
  reset: 'Charge full amount & reset cycle',
  auto: 'Prorate upgrades, schedule downgrades',
}

export interface ProrationBehaviorProps<T extends string> {
  organization: schemas['Organization']
  value: T
  onValueChange: (value: T) => void
  labels?: Record<T, string>
  disabled?: boolean
}

export const ProrationBehavior = <T extends string = ProrationBehaviorSetting>({
  organization,
  value,
  onValueChange,
  labels = PRORATION_BEHAVIOR_LABELS as Record<T, string>,
  ...props
}: ProrationBehaviorProps<T>) => {
  return (
    <Box flexDirection="column" rowGap="s">
      <Select
        {...props}
        value={value}
        onValueChange={(value) => onValueChange(value as T)}
      >
        <SelectTrigger>{labels[value]}</SelectTrigger>
        <SelectContent>
          {Object.entries<string>(labels)
            .filter(
              ([key]) =>
                key !== 'reset' ||
                organization.feature_settings?.reset_proration_behavior_enabled,
            )
            .map(([key, label]) => (
              <SelectItem value={key} key={key}>
                {label}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
      {value === 'auto' && (
        <p className="dark:text-polar-500 text-xs text-gray-500">
          Use 2027-01 as your API version to ensure compatibility
        </p>
      )}
    </Box>
  )
}
