from plotly.io import to_html
import pandas as pd
import plotly.express as px

def format_section_items(items):
    if isinstance(items, list):
        return "".join(f"<li>{item}</li>" for item in items)
    elif isinstance(items, str) and items.strip():
        return f"<li>{items}</li>"
    else:
        return "<li>None</li>"

def renderQuestion(question_number, question, analysis, chart_info):
    try:
        df = pd.DataFrame(chart_info["data"])
        chart_type = chart_info["chart_type"]
        x_label = chart_info["x_label"]
        y_label = chart_info["y_label"]
        title = chart_info["title"]

        if chart_type == "bar" or chart_type=="multibar":
            fig = px.bar(df, x=x_label, y=y_label, title=title, text=y_label)
            fig.update_traces(textposition="outside")
            fig.update_layout(xaxis_tickangle=-45)

            y_columns = [
                col for col in df.columns 
                if col != x_label and pd.api.types.is_numeric_dtype(df[col])
            ]

            melted_df = df.melt(id_vars=[x_label], value_vars=y_columns,
                                var_name="Metric", value_name="Score")
            fig = px.bar(
                melted_df,
                x=x_label,
                y="Score",
                color="Metric",
                barmode="group",
                title=title
            )

        elif chart_type == "hbar":
            fig = px.bar(df, x=y_label, y=x_label, title=title, text=y_label, orientation='h')
            fig.update_traces(textposition="outside")

        elif chart_type == "line":
            fig = px.line(df, x=x_label, y=y_label, title=title, markers=True)

        elif chart_type == "scatter":
            fig = px.scatter(df, x=x_label, y=y_label, title=title)

        elif chart_type == "pie":
            fig = px.pie(df, names="label", values="value", title=title)

        else:
            fig = px.bar(df, x=x_label, y=y_label, title=title, text=y_label)  

        fig.update_layout(width=900, height=550)

        chart_html = to_html(fig, full_html=False, include_plotlyjs=False)

        return f"""
        <section style="margin-bottom: 80px;">
            <h2>Question {question_number}</h2>
            <h3>{question}</h3>
            
            <h4>Summary:</h4>
            <p>{analysis.get('summary', '')}</p>

            <h4>Key Findings:</h4>
            <ul>{format_section_items(analysis.get('keyfindings', []))}</ul>

            <h4>Correlations:</h4>
            <ul>{format_section_items(analysis.get('correlations', []))}</ul>

            <h4>Outliers:</h4>
            <ul>{format_section_items(analysis.get('outliers', []))}</ul>

            <h4>Implications:</h4>
            <ul>{format_section_items(analysis.get('implications', []))}</ul>

            <h4>Visualization:</h4>
            <div>{chart_html}</div>
        </section>
    """
    except Exception as e:
        return f"""
        <section style="margin-bottom: 80px;">
            <h2>Question {question_number}</h2>
            <h3>{question}</h3>
            
            <h4>Summary:</h4>
            <p>{analysis.get('summary', '')}</p>

            <h4>Key Findings:</h4>
            <ul>{"".join(f"<li>{item}</li>" for item in analysis.get('keyfindings', []))}</ul>

            <h4>Correlations:</h4>
            <ul>{"".join(f"<li>{item}</li>" for item in analysis.get('correlations', []))}</ul>

            <h4>Outliers:</h4>
            <ul>{"".join(f"<li>{item}</li>" for item in analysis.get('outliers', []))}</ul>

            <h4>Implications:</h4>
            <ul>{"".join(f"<li>{item}</li>" for item in analysis.get('implications', []))}</ul>

        </section>
        """