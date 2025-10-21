import React, { useEffect, useState } from "react";
import {
  render,
  Banner,
  BlockStack,
  Text,
  useBuyerJourneyIntercept,
  useExtensionCapability,
  useShippingAddress,
  useSettings,
  useTranslate,
} from "@shopify/checkout-ui-extensions-react";

render("Checkout::Dynamic::Render", () => <App />);

function App() {
  const shippingAddress = useShippingAddress();
  const canBlockProgress = useExtensionCapability("block_progress");
  const settings = useSettings();
  const translate = useTranslate();
  const [address, setAddress] = useState({ address1: "", address2: "" });
  const [showError, setShowError] = useState(false);
  const [addressErrors, setAddressErrors] = useState({ address1: false, address2: false });

  const MAX_ADDRESS_LENGTH = settings.max_address_length || 50;
  const ERROR_TITLE = settings.error_message_title || translate("address_too_long_error");
  const WARNING_TITLE = settings.warning_message_title || translate("address_too_long_warning");

  // Keep the address state up to date
  useEffect(() => {
    if (shippingAddress) {
      setAddress({
        address1: shippingAddress.address1 || "",
        address2: shippingAddress.address2 || "",
      });
    }
  }, [shippingAddress?.address1, shippingAddress?.address2]);

  // Check for address length violations
  useEffect(() => {
    const errors = {
      address1: address.address1 && address.address1.length > MAX_ADDRESS_LENGTH,
      address2: address.address2 && address.address2.length > MAX_ADDRESS_LENGTH,
    };
    setAddressErrors(errors);
  }, [address.address1, address.address2]);

  function isAddressValid() {
    return (
      (!address.address1 || address.address1.length <= MAX_ADDRESS_LENGTH) &&
      (!address.address2 || address.address2.length <= MAX_ADDRESS_LENGTH)
    );
  }

  function getAddressViolations() {
    const violations = [];
    if (address.address1 && address.address1.length > MAX_ADDRESS_LENGTH) {
      violations.push(translate("address_violation_item", {
        fieldName: translate("field_street"),
        currentLength: address.address1.length,
        maxLength: MAX_ADDRESS_LENGTH
      }));
    }
    if (address.address2 && address.address2.length > MAX_ADDRESS_LENGTH) {
      violations.push(translate("address_violation_item", {
        fieldName: translate("field_additional_info"),
        currentLength: address.address2.length,
        maxLength: MAX_ADDRESS_LENGTH
      }));
    }
    return violations;
  }

  // Intercept checkout navigation
  useBuyerJourneyIntercept(({ canBlockProgress }) => {
    if (!canBlockProgress) return { behavior: "allow" };

    if (!isAddressValid()) {
      setShowError(true);
      return {
        behavior: "block",
        reason: "Address too long",
      };
    }

    setShowError(false);
    return { behavior: "allow" };
  });

  // Don't render anything if addresses are valid
  if (isAddressValid() && !showError) {
    return null;
  }

  return (
    <BlockStack>
      {showError && (
        <Banner
          status="critical"
          title={ERROR_TITLE}
        >
          <BlockStack>
            <Text>
              {translate("address_violations_intro", { maxLength: MAX_ADDRESS_LENGTH })}
            </Text>
            {getAddressViolations().map((violation, index) => (
              <Text key={index}>• {violation}</Text>
            ))}
            <Text>
              {translate("address_shorten_request")}
            </Text>
          </BlockStack>
        </Banner>
      )}
      
      {!showError && (addressErrors.address1 || addressErrors.address2) && (
        <Banner
          status="warning"
          title={WARNING_TITLE}
        >
          <BlockStack>
            <Text>
              {translate("address_violations_intro", { maxLength: MAX_ADDRESS_LENGTH })}
            </Text>
            {getAddressViolations().map((violation, index) => (
              <Text key={index}>• {violation}</Text>
            ))}
            <Text>
              {translate("address_shorten_warning")}
            </Text>
          </BlockStack>
        </Banner>
      )}
    </BlockStack>
  );
}