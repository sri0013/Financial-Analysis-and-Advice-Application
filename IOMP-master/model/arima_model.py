import sys
import json
import pandas as pd
from statsmodels.tsa.arima.model import ARIMA

def calculate_slope(data_points):
    if len(data_points) < 2:
        return 0.0
    # Assuming data_points are sorted by time
    x = pd.to_datetime([dp['time'] for dp in data_points])
    y = [dp['value'] for dp in data_points]

    # Convert datetime to numerical representation (e.g., timestamps)
    x_numeric = [ts.timestamp() for ts in x]

    # Simple linear regression to find slope
    n = len(x_numeric)
    sum_xy = sum(x_numeric[i] * y[i] for i in range(n))
    sum_x = sum(x_numeric)
    sum_y = sum(y)
    sum_x2 = sum(xi**2 for xi in x_numeric)

    try:
        slope = (n * sum_xy - sum_x * sum_y) / (n * sum_x2 - sum_x**2)
    except ZeroDivisionError:
        slope = 0.0 # Handle cases where all x values are the same

    return slope

if __name__ == "__main__":
    input_data_str = sys.argv[1]
    input_data = json.loads(input_data_str)

    # Extract values and create a pandas Series
    # Ensure data is sorted by time for ARIMA
    df = pd.DataFrame(input_data).sort_values(by='time')
    series = pd.Series(df['value'].values, index=pd.to_datetime(df['time']))

    # Fit ARIMA model
    # Order (p,d,q) needs to be determined. For simplicity, let's start with a common order.
    # In a real-world scenario, you'd use auto_arima or ACF/PACF plots to determine this.
    try:
        model = ARIMA(series, order=(5,1,0)) # Example order
        model_fit = model.fit()

        # Forecast next few steps (e.g., 5 days)
        forecast_steps = 5
        forecast = model_fit.predict(start=len(series), end=len(series) + forecast_steps - 1)

        # Prepare forecast data for output
        forecast_output = []
        last_date = series.index[-1]
        for i, val in enumerate(forecast):
            # Create new dates for the forecast
            new_date = last_date + pd.Timedelta(days=i+1)
            forecast_output.append({'time': new_date.strftime('%Y-%m-%d'), 'value': val})

        # Combine historical and forecast data to calculate overall slope
        all_data_points = input_data + forecast_output
        overall_slope = calculate_slope(all_data_points)

        print(json.dumps({
            "status": "success",
            "forecast": forecast_output,
            "overall_slope": overall_slope
        }))

    except Exception as e:
        print(json.dumps({
            "status": "error",
            "message": str(e)
        }))
