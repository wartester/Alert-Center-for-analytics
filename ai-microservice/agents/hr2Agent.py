from states import AgentState
from llm import llm

def get_hr2_opinion(state: AgentState) -> AgentState:
    insights = state['negative_insights']
    hr1_opinion = state['hr1_opinion']
    query = state['query']
    dept = state['dept']
    # print("Getting HR2's opinion.")

    if not insights and not hr1_opinion:
        hr2_opinion = "No insights or HR1 opinion available to provide a second opinion on."
    else:
        insights_str = "\n".join([f"- {i.insightSummary} (Priority: {i.priority}, Employees: {i.number_of_employees if i.number_of_employees is not None else 'N/A'})" for i in insights])
        hr2_prompt = f"""
        As another HR representative (HR2) for the {dept} department, review the following insights and HR1's opinion related to the query "{query}".
        Provide your independent opinion and interpretation. Do you agree or disagree with HR1? What additional points or differing perspectives do you have on the insights and give in one paragraph?
        Insights:
        {insights_str}
        HR1's Opinion:
        {hr1_opinion}
        User Query: {query}

        What are your key takeaways, agreements/disagreements with HR1, and reasons for attrition?
        """
        response = llm.invoke(hr2_prompt)
        hr2_opinion = response.content

    # print("Got HR2's opinion.")
    return {'hr2_opinion': hr2_opinion}

