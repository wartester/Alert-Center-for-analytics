from states import AgentState
def validate_negative_insights(state: AgentState) -> str:
    negative_insights = state.get('negative_insights', [])
    insights = state.get('insights', [])
    retry_count = state.get('retry_count', 0)
    # print("-"*100)
    # print(retry_count)
    # print(f"Validation: Checking negative insights. Found {len(negative_insights)} negative insights out of {len(insights)} total insights. Retry count: {retry_count}")

    if not negative_insights:
        # print("Validation failed: No negative insights found.")
        if retry_count < 4:
            # print("Validation: Suggesting retry for 'identify_negative_insights'.")
            return "retry_identify_negative_insights"
        else:
            # print("Validation: Retry limit reached. Proceeding without negative insights.")
            return "proceed_without_negative"

    # print("Validation successful: Negative insights found.")
    return "proceed_with_negative"



