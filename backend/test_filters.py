from finvizfinance.screener.overview import Overview

# Create an overview object
foverview = Overview()

# The get_filters() method returns a list of all valid filter key names
all_filters = foverview.get_filters()
print("--- All Available Filter Keys ---")
for f in all_filters:
    print(f)

# The get_filter_options() method shows all valid values for a given filter
print("\n--- Options for 'Analyst Recom' ---")
recom_options = foverview.get_filter_options('Analyst Recom')
print(recom_options)