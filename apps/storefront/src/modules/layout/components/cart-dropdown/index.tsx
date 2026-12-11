"use client"

import {
  Popover,
  PopoverButton,
  PopoverPanel,
  Transition,
} from "@headlessui/react"
import { convertToLocale } from "@lib/util/money"
import { CART_SETTLED_EVENT, CART_UPDATED_EVENT } from "@lib/util/cart-events"
import { ShoppingBag } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { Button } from "@modules/common/components/ui"
import DeleteButton from "@modules/common/components/delete-button"
import LineItemOptions from "@modules/common/components/line-item-options"
import LineItemPrice from "@modules/common/components/line-item-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"
import { usePathname } from "next/navigation"
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"

const CART_COUNT_STORAGE_KEY = "b4u_cart_count"

function readCachedCount() {
  if (typeof window === "undefined") {
    return 0
  }

  try {
    return Number(window.localStorage.getItem(CART_COUNT_STORAGE_KEY)) || 0
  } catch {
    return 0
  }
}

const CartDropdown = () => {
  const [cart, setCart] = useState<HttpTypes.StoreCart | null>(null)
  // The server renders an empty badge; the cached count is read before the
  // first paint so it shows without a flash or a hydration mismatch.
  const [count, setCount] = useState(0)
  const seededCount = useRef<number | null>(null)
  useLayoutEffect(() => {
    const cached = readCachedCount()
    seededCount.current = cached
    if (cached) setCount(cached)
  }, [])
  const [hiddenItemIds, setHiddenItemIds] = useState<Set<string>>(new Set())
  const [isCartLoading, setIsCartLoading] = useState(false)
  const [activeTimer, setActiveTimer] = useState<ReturnType<typeof setTimeout> | undefined>(
    undefined
  )
  const [cartDropdownOpen, setCartDropdownOpen] = useState(false)

  const fetchCount = useCallback(async () => {
    const res = await fetch("/api/cart-count")
    const data = await res.json()
    const nextCount = data.count ?? 0
    setCount(nextCount)
    try {
      window.localStorage.setItem(CART_COUNT_STORAGE_KEY, String(nextCount))
    } catch {
      // localStorage may be unavailable (private browsing) — badge still works, just unhydrated on next load.
    }
  }, [])

  // Basket requests still in flight. While any are pending, the server
  // hasn't caught up with the optimistic count yet, so reading it would show
  // the old basket (e.g. "Your basket is empty" straight after adding).
  const pendingRef = useRef(0)
  // Set once the item list has been asked for, so it's kept in sync after.
  const cartWantedRef = useRef(false)

  const fetchFullCart = useCallback(async () => {
    cartWantedRef.current = true
    setIsCartLoading(true)
    if (pendingRef.current > 0) return // handleCartSettled fetches once it's done
    try {
      const res = await fetch("/api/cart")
      const data = await res.json()
      setCart(data.cart ?? null)
      setHiddenItemIds(new Set())
    } finally {
      setIsCartLoading(false)
    }
  }, [])

  const handleCartUpdated = useCallback(
    (e: Event) => {
      const { delta, rollback } =
        (e as CustomEvent<{ delta?: number; rollback?: boolean }>).detail ?? {}

      if (typeof delta === "number") {
        if (!rollback) pendingRef.current += 1
        // Apply instantly so the badge never waits on a round trip. If the
        // dropdown's own item list is currently loaded, totalItems is derived
        // from it (see below) and already reflects optimistic add/remove
        // locally — this just keeps the badge correct for changes made
        // elsewhere on the page (e.g. "Add to basket" on a product card).
        setCount((current) => {
          const next = Math.max(0, current + delta)
          try {
            window.localStorage.setItem(CART_COUNT_STORAGE_KEY, String(next))
          } catch {
            // localStorage may be unavailable (private browsing).
          }
          return next
        })
      } else {
        // No optimistic delta: nothing in flight, so the server is current.
        fetchCount()
      }
    },
    [fetchCount]
  )

  // Reconcile with the server once the request has actually finished, in
  // case the optimistic delta didn't match what happened (e.g. it failed).
  const handleCartSettled = useCallback(() => {
    pendingRef.current = Math.max(0, pendingRef.current - 1)
    if (pendingRef.current > 0) return
    fetchCount()
    if (cartWantedRef.current) fetchFullCart()
  }, [fetchCount, fetchFullCart])

  useEffect(() => {
    fetchCount()
    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdated)
    window.addEventListener(CART_SETTLED_EVENT, handleCartSettled)
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdated)
      window.removeEventListener(CART_SETTLED_EVENT, handleCartSettled)
    }
  }, [fetchCount, handleCartUpdated, handleCartSettled])

  const open = () => {
    setCartDropdownOpen(true)
    fetchFullCart()
  }
  const close = () => setCartDropdownOpen(false)

  const visibleItems = cart?.items?.filter((item) => !hiddenItemIds.has(item.id))

  const totalItems = visibleItems
    ? visibleItems.reduce((acc, item) => acc + item.quantity, 0)
    : count

  const subtotal = cart?.subtotal ?? 0
  const itemRef = useRef<number>(count)

  const timedOpen = () => {
    open()

    const timer = setTimeout(close, 5000)

    setActiveTimer(timer)
  }

  const openAndCancel = () => {
    if (activeTimer) {
      clearTimeout(activeTimer)
    }

    open()
  }

  // Clean up the timer when the component unmounts
  useEffect(() => {
    return () => {
      if (activeTimer) {
        clearTimeout(activeTimer)
      }
    }
  }, [activeTimer])

  const pathname = usePathname()

  // open basket dropdown when modifying the basket items, but only if we're not on the basket page
  useEffect(() => {
    // Restoring the cached count on load is not a basket change.
    if (seededCount.current !== null) {
      if (count === seededCount.current) seededCount.current = null
      itemRef.current = count
      return
    }
    if (itemRef.current !== count && !pathname.includes("/cart")) {
      timedOpen()
    }
    itemRef.current = count
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count])

  return (
    <div
      className="h-full z-50"
      onMouseEnter={openAndCancel}
      onMouseLeave={close}
    >
      <Popover className="relative h-full">
        <PopoverButton className="h-full">
          <LocalizedClientLink
            className="relative flex items-center h-full hover:text-ui-fg-base transition-colors"
            href="/cart"
            aria-label={`Basket (${totalItems} item${totalItems === 1 ? "" : "s"})`}
            data-testid="nav-cart-link"
          >
            <span className="relative flex">
              <ShoppingBag />
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-clay-600 px-1 text-[10px] font-medium text-white">
                  {totalItems}
                </span>
              )}
            </span>
          </LocalizedClientLink>
        </PopoverButton>
        <Transition
          show={cartDropdownOpen}
          as={Fragment}
          enter="transition ease-out duration-200"
          enterFrom="opacity-0 translate-y-1"
          enterTo="opacity-100 translate-y-0"
          leave="transition ease-in duration-150"
          leaveFrom="opacity-100 translate-y-0"
          leaveTo="opacity-0 translate-y-1"
        >
          <PopoverPanel
            static
            className="hidden small:block absolute top-[calc(100%+1px)] right-0 bg-ui-bg-base border-x border-b border-gray-200 w-105 text-ui-fg-base"
            data-testid="nav-cart-dropdown"
          >
            <div className="p-4 flex items-center justify-center">
              <h3 className="text-large-semi">Basket</h3>
            </div>
            {isCartLoading ? (
              <div className="px-4 pb-4 grid grid-cols-1 gap-y-8 animate-pulse">
                {[0, 1].map((i) => (
                  <div className="grid grid-cols-[122px_1fr] gap-x-4" key={i}>
                    <div className="w-24 aspect-square rounded-large bg-ui-bg-subtle" />
                    <div className="flex flex-col gap-y-2 py-1">
                      <div className="h-3 w-3/4 rounded-sm bg-ui-bg-subtle" />
                      <div className="h-3 w-1/2 rounded-sm bg-ui-bg-subtle" />
                      <div className="h-3 w-1/3 rounded-sm bg-ui-bg-subtle" />
                    </div>
                  </div>
                ))}
              </div>
            ) : cart && visibleItems?.length ? (
              <>
                <div className="overflow-y-scroll max-h-100.5 px-4 grid grid-cols-1 gap-y-8 no-scrollbar p-px">
                  {visibleItems
                    .sort((a, b) => {
                      return (a.created_at ?? "") > (b.created_at ?? "")
                        ? -1
                        : 1
                    })
                    .map((item) => (
                      <div
                        className="grid grid-cols-[122px_1fr] gap-x-4"
                        key={item.id}
                        data-testid="cart-item"
                      >
                        <LocalizedClientLink
                          href={`/products/${item.product_handle}`}
                          className="w-24"
                        >
                          <Thumbnail
                            thumbnail={item.thumbnail}
                            images={item.variant?.product?.images}
                            size="square"
                          />
                        </LocalizedClientLink>
                        <div className="flex flex-col justify-between flex-1">
                          <div className="flex flex-col flex-1">
                            <div className="flex items-start justify-between">
                              <div className="flex flex-col text-ellipsis whitespace-nowrap mr-4 w-45">
                                <h3 className="text-base-regular overflow-hidden text-ellipsis">
                                  <LocalizedClientLink
                                    href={`/products/${item.product_handle}`}
                                    data-testid="product-link"
                                  >
                                    {item.title}
                                  </LocalizedClientLink>
                                </h3>
                                <LineItemOptions
                                  variant={item.variant}
                                  data-testid="cart-item-variant"
                                  data-value={item.variant}
                                />
                                <span
                                  data-testid="cart-item-quantity"
                                  data-value={item.quantity}
                                >
                                  Quantity: {item.quantity}
                                </span>
                              </div>
                              <div className="flex justify-end">
                                <LineItemPrice
                                  item={item}
                                  style="tight"
                                  currencyCode={cart.currency_code}
                                />
                              </div>
                            </div>
                          </div>
                          <DeleteButton
                            id={item.id}
                            quantity={item.quantity}
                            onRemoved={() =>
                              setHiddenItemIds((prev) => new Set(prev).add(item.id))
                            }
                            onRestore={() =>
                              setHiddenItemIds((prev) => {
                                const next = new Set(prev)
                                next.delete(item.id)
                                return next
                              })
                            }
                            className="mt-1"
                            data-testid="cart-item-remove-button"
                          >
                            Remove
                          </DeleteButton>
                        </div>
                      </div>
                    ))}
                </div>
                <div className="p-4 flex flex-col gap-y-4 text-small-regular">
                  <div className="flex items-center justify-between">
                    <span className="text-ui-fg-base font-semibold">
                      Subtotal{" "}
                      <span className="font-normal">(excl. taxes)</span>
                    </span>
                    <span
                      className="text-large-semi"
                      data-testid="cart-subtotal"
                      data-value={subtotal}
                    >
                      {convertToLocale({
                        amount: subtotal,
                        currency_code: cart.currency_code,
                      })}
                    </span>
                  </div>
                  <LocalizedClientLink href="/cart" passHref>
                    <Button
                      className="w-full"
                      size="large"
                      data-testid="go-to-cart-button"
                    >
                      Go to basket
                    </Button>
                  </LocalizedClientLink>
                </div>
              </>
            ) : (
              <div>
                <div className="flex py-16 flex-col gap-y-4 items-center justify-center">
                  <div className="bg-gray-900 text-small-regular flex items-center justify-center w-6 h-6 rounded-full text-white">
                    <span>0</span>
                  </div>
                  <span>Your basket is empty.</span>
                  <div>
                    <LocalizedClientLink href="/store">
                      <>
                        <span className="sr-only">Go to all products page</span>
                        <Button onClick={close}>Explore products</Button>
                      </>
                    </LocalizedClientLink>
                  </div>
                </div>
              </div>
            )}
          </PopoverPanel>
        </Transition>
      </Popover>
    </div>
  )
}

export default CartDropdown
