from states import AgentState
import json
from llm import llm
from models import Insight

def generate_insights(state: AgentState) -> AgentState:
    employees = state['employees']
    query = state['query']
    dept = state['dept']
    emp_count = state['emp_count']
    # print(f"Generating insights based on query: '{query}' for {len(employees)} employees in department {dept}.")

    insights_list = []

    if employees:
        employee_data_str = json.dumps(employees)
        insight_prompt = f"""
        "closely comple yourself with given dept data"
        Analyze the following employee data for the {dept} department and generate specific, actionable insights related to the user's query.
        Focus on identifying patterns, reasons for separation (especially negative ones like 'bad manager', 'poor working conditions', 'lack of growth'),
        and also performance issues like 'low performance', 'under performing', 'not performing well in projects', and areas of concern. All the insights should follow same format.
        Examples of the insights summary:
        x% of employess are leaving because of that reason in that department at that location.
        EID001
        EID002
        EID003
        Represent each distinct finding as a separate insight.
        Query: {query}
        Employee Data (snippet):
        {employee_data_str}

        for every caliculation you did make them accurate and dont use generic words like (signiicant, atleast and some other ) in title and insightsummary 

        Based on this data, identify key insights. For each insight, provide:
        - title of insight (a short one liner title starting with percentage of employees {emp_count}
        - category ('positive', 'negative') of insight
        - A detailed insight with atleast 150 words.
        - The department it pertains to ({dept}).
        - A status ('new').
        - A priority ('high', 'critical', 'medium', 'low') based on the potential impact.
        - If applicable, the number of employees directly related to this insight (e.g., number of employees leaving for a specific reason).
        - list all the employees by giving their employee id in string

        Generate the insight if the percentage of the insight is greater than 10%. If the calculated percentage appread again then discard the task
        From the number_of_employees calculate the percentage and add it to the insightSummary and always add the percentage of employees for 
        insight use exact percentage
        Return the insights as a JSON list, where each item is an object matching the following schema:
        {{
          "title" : "string"
          "category" : "string"
          "insightSummary": "string",
          "department": "string",
          "status": "string",
          "priority": "string",
          "list_of_employees": "list of strings"
          "number_of_employees": "integer or null",
        }}
        Ensure the response is a valid JSON array of insight objects.
        
        """

        try:
            response = llm.invoke(insight_prompt)
            print(response)
            json_string = response.content.strip()
            json_string = json_string[len("```json\n"):].rstrip("```")
            print('='*100)
            print(json_string)
            parsed_insights_data = json.loads(json_string)

            if isinstance(parsed_insights_data, list):
                for item in parsed_insights_data:
                    try:
                        # print(item)
                        insights_list.append(Insight(**item))
                    except Exception as e:
                        print(f"Warning: Could not parse insight item: {item}. Error: {e}")
            else:
                 print(f"Warning: LLM response was not a list: {parsed_insights_data}")
                 insights_list.append(Insight(
                    description=f"Could not parse insights from LLM response. Raw response: {response.content}...",
                    department=dept,
                    priority="low"
                 ))

        except json.JSONDecodeError as e:
            print(f"Error decoding JSON from LLM response: {e}")
            insights_list.append(Insight(
                description=f"Failed to generate structured insights due to JSON parsing error. Raw response: {response.content}...",
                department=dept,
                priority="medium"
            ))
        except Exception as e:
            # print(f"An unexpected error occurred during insight generation: {e}")
            insights_list.append(Insight(
                description=f"An unexpected error occurred during insight generation. Error: {e}",
                department=dept,
                priority="medium"
            ))


    # print(f"Generated {len(insights_list)} insights.")
    return {'insights': insights_list}


