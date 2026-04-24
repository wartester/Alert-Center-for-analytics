from states import AgentState
from llm import llm
from time import sleep

def get_hr1_opinion(state: AgentState) -> AgentState:
    insights = state['negative_insights']
    query = state['query']
    dept = state['dept']
    # print("Getting HR1's opinion.")

    if not insights:
        hr1_opinion = "No specific insights were generated to provide an opinion on."
    else:
        insights_str = "\n".join([f"- {i.insightSummary} (Priority: {i.priority}, Employees: {i.number_of_employees if i.number_of_employees is not None else 'N/A'})" for i in insights])
        hr1_prompt = f"""
        As an HR representative (HR1) for the {dept} department, review the following insights generated from employee data related to the query "{query}".
        Provide your opinion and interpretation based on these insights, focusing on the insights give the reasons that you can analyze and patterns accross the 
        employess give the information and provide them in one paragraph.
        Insights:
        {insights_str}

        What are your key reasons for the attrition?
        """
        sleep(5)
        response = llm.invoke(hr1_prompt)
        hr1_opinion = response.content

    # print("Got HR1's opinion.")
    return {'hr1_opinion': hr1_opinion}


