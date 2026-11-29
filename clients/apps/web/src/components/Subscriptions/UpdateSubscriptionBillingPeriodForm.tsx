'use client'

import { useUpdateSubscription } from '@/hooks/queries/subscriptions'
import { extractApiErrorMessage, setValidationErrors } from '@/utils/api/errors'
import { isValidationError, schemas } from '@polar-sh/client'
import { Button } from '@polar-sh/orbit'
import { Box } from '@polar-sh/orbit/Box'
import DateTimePicker from '@polar-sh/ui/components/atoms/DateTimePicker'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@polar-sh/ui/components/ui/form'
import { useCallback, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import {
  PRORATION_BEHAVIOR_LABELS,
  ProrationBehavior,
} from '../Settings/ProrationBehavior'
import { toast } from '../Toast/use-toast'
import { subscriptionUpdateValidationDiscriminators } from './utils'

const BILLING_PERIOD_PRORATION_LABELS = {
  none: "Don't prorate",
  prorate: PRORATION_BEHAVIOR_LABELS.prorate,
  invoice: PRORATION_BEHAVIOR_LABELS.invoice,
}

const BILLING_PERIOD_PRORATION_DESCRIPTIONS = {
  none: 'The customer is not credited or charged for the change.',
  prorate:
    'Removed days are credited and added days are charged on the next invoice.',
  invoice:
    'Added days are charged now. Removed days are credited on the next invoice.',
}

export const UpdateSubscriptionBillingPeriodForm = ({
  subscription,
  organization,
  onUpdate,
}: {
  subscription: schemas['Subscription']
  organization: schemas['Organization']
  onUpdate?: () => void
}) => {
  const updateSubscription = useUpdateSubscription(subscription.id)

  const minDate = useMemo<Date>(() => {
    const tomorrow = new Date()
    tomorrow.setHours(0, 0, 0, 0)
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow
  }, [])

  const form = useForm<schemas['SubscriptionUpdateBillingPeriod']>({
    defaultValues: {
      current_billing_period_end: subscription.current_period_end || undefined,
      proration_behavior: null,
    },
  })
  const { control, handleSubmit, setError } = form

  const onSubmit = useCallback(
    async (body: schemas['SubscriptionUpdateBillingPeriod']) => {
      await updateSubscription.mutateAsync(body).then(({ error }) => {
        if (error) {
          if (error.detail)
            if (isValidationError(error.detail)) {
              setValidationErrors(
                error.detail,
                setError,
                undefined,
                subscriptionUpdateValidationDiscriminators,
              )
            } else {
              toast({
                title: 'Billing period update failed',
                description: `Error while updating billing period for ${subscription.product.name}: ${extractApiErrorMessage(error)}`,
              })
            }
          return
        }

        toast({
          title: 'Billing period updated',
          description: `Billing period for ${subscription.product.name} has been successfully updated`,
        })
        onUpdate?.()
      })
    },
    [updateSubscription, subscription, setError, onUpdate],
  )

  return (
    <Box flexDirection="column" rowGap="l">
      <p className="dark:text-polar-500 text-sm text-gray-500">
        Move the end of the current billing period to a new date in the future.
        Without proration, a later date gives the customer additional free
        subscription time.
      </p>

      <Form {...form}>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit(onSubmit)}>
          <FormField
            control={control}
            name="current_billing_period_end"
            rules={{
              required: 'Please select a billing period end date',
              validate: (value) =>
                value !== subscription.current_period_end ||
                'Select a new end date for the billing period.',
            }}
            render={({ field }) => {
              return (
                <FormItem>
                  <FormLabel>Billing Period End Date</FormLabel>

                  <DateTimePicker
                    value={field.value}
                    onChange={field.onChange}
                    disabled={minDate ? { before: minDate } : undefined}
                  />

                  <FormMessage />
                  {field.value && (
                    <FormDescription>
                      {subscription.cancel_at_period_end
                        ? 'The subscription is set to cancel at the end of the period: it will end on the selected date instead.'
                        : 'The subscription will renew on the selected date and the customer will be charged for the next billing period.'}
                    </FormDescription>
                  )}
                </FormItem>
              )
            }}
          />

          {subscription.status !== 'trialing' &&
            !subscription.cancel_at_period_end && (
              <FormField
                control={control}
                name="proration_behavior"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Proration behavior</FormLabel>
                    <FormControl>
                      <div>
                        <ProrationBehavior
                          organization={organization}
                          labels={BILLING_PERIOD_PRORATION_LABELS}
                          value={field.value ?? 'none'}
                          onValueChange={(value) =>
                            field.onChange(value === 'none' ? null : value)
                          }
                        />
                      </div>
                    </FormControl>
                    <FormDescription>
                      {
                        BILLING_PERIOD_PRORATION_DESCRIPTIONS[
                          field.value ?? 'none'
                        ]
                      }
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

          <Button
            type="submit"
            loading={updateSubscription.isPending}
            disabled={updateSubscription.isPending}
            className="w-fit"
          >
            Update Billing Period
          </Button>
        </form>
      </Form>
    </Box>
  )
}
