'use client'

import ProductPriceLabel from '@/components/Products/ProductPriceLabel'
import { toast } from '@/components/Toast/use-toast'
import { useProducts } from '@/hooks/queries'
import { useCreateSubscription } from '@/hooks/queries/subscriptions'
import { extractApiErrorMessage, setValidationErrors } from '@/utils/api/errors'
import { isFreePrice } from '@/utils/product'
import { isValidationError, schemas } from '@polar-sh/client'
import { Button, InlineModalHeader, Text } from '@polar-sh/orbit'
import { Box } from '@polar-sh/orbit/Box'
import { Combobox } from '@polar-sh/ui/components/atoms/Combobox'
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@polar-sh/ui/components/ui/form'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

interface AddSubscriptionForm {
  product_id: string
}

const isFreeProduct = (product: schemas['Product'], currency: string) => {
  const prices = product.prices.filter(
    (price) => price.price_currency === currency,
  )
  return prices.length > 0 && prices.every(isFreePrice)
}

export const AddSubscriptionModal = ({
  organization,
  customer,
  onClose,
}: {
  organization: schemas['Organization']
  customer: schemas['Customer']
  onClose: () => void
}) => {
  const currency = organization.default_presentment_currency
  const [productQuery, setProductQuery] = useState('')
  const { data: products, isLoading } = useProducts(organization.id, {
    is_recurring: true,
    query: productQuery || undefined,
    sorting: ['price_amount'],
    limit: 100,
  })
  const freeProducts = (products?.items ?? []).filter((product) =>
    isFreeProduct(product, currency),
  )
  const [selectedProduct, setSelectedProduct] = useState<
    schemas['Product'] | null
  >(null)

  const createSubscription = useCreateSubscription()
  const form = useForm<AddSubscriptionForm>({
    defaultValues: { product_id: '' },
  })

  const onSubmit = async ({ product_id }: AddSubscriptionForm) => {
    const { error } = await createSubscription.mutateAsync({
      customer_id: customer.id,
      product_id,
    })

    if (error) {
      if (isValidationError(error.detail)) {
        setValidationErrors(error.detail, form.setError)
        return
      }
      toast({
        title: 'Subscription Not Added',
        description: extractApiErrorMessage(error),
      })
      return
    }

    toast({
      title: 'Subscription Added',
      description: `${customer.name || customer.email || 'The customer'} is now subscribed to ${selectedProduct?.name ?? 'the product'}.`,
    })
    onClose()
  }

  return (
    <Box flexDirection="column" overflowY="auto">
      <InlineModalHeader hide={onClose}>
        <Text variant="heading-xs" as="h2">
          Add subscription
        </Text>
      </InlineModalHeader>
      <Form {...form}>
        <Box
          as="form"
          onSubmit={form.handleSubmit(onSubmit)}
          flexDirection="column"
          rowGap="xl"
          paddingHorizontal="2xl"
          paddingBottom="3xl"
        >
          <Text color="muted">
            Subscribe this customer to a free product. No order is created and
            no confirmation email is sent. For paid products, send the customer
            through a checkout.
          </Text>
          <FormField
            control={form.control}
            name="product_id"
            rules={{ required: 'Select a product' }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Product</FormLabel>
                <Combobox
                  items={freeProducts}
                  value={field.value || null}
                  selectedItem={selectedProduct}
                  onChange={(value) => {
                    if (value === null) return
                    setSelectedProduct(
                      freeProducts.find(({ id }) => id === value) ?? null,
                    )
                    field.onChange(value)
                  }}
                  onQueryChange={setProductQuery}
                  getItemValue={(product) => product.id}
                  getItemLabel={(product) => product.name}
                  renderItem={(product) => (
                    <Box alignItems="center" columnGap="s" minWidth={0}>
                      <Text as="span">{product.name}</Text>
                      <Text as="span" color="muted">
                        <ProductPriceLabel
                          product={product}
                          currency={currency}
                        />
                      </Text>
                    </Box>
                  )}
                  isLoading={isLoading}
                  placeholder="Select a product"
                  searchPlaceholder="Search products…"
                  emptyLabel="No free subscription products found"
                  className="w-full"
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <Box justifyContent="end" columnGap="s">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={createSubscription.isPending}>
              Add subscription
            </Button>
          </Box>
        </Box>
      </Form>
    </Box>
  )
}
